function saveAnswer(isCorrect, question) {
  var stats = getStats();
  if (!stats.total) stats.total = 0;
  if (!stats.correct) stats.correct = 0;
  if (!stats.incorrect) stats.incorrect = 0;
  if (!stats.topics) stats.topics = {};

  stats.total++;
  if (isCorrect) {
    stats.correct++;
  } else {
    stats.incorrect++;
  }

  if (!stats.topics[question.topic]) {
    stats.topics[question.topic] = { total: 0, correct: 0, incorrect: 0 };
  }
  stats.topics[question.topic].total++;
  if (isCorrect) {
    stats.topics[question.topic].correct++;
  } else {
    stats.topics[question.topic].incorrect++;
  }

  localStorage.setItem('quiz_stats', JSON.stringify(stats));
}

function saveMissed(questionId) {
  var missed = getMissedIds();
  if (missed.indexOf(questionId) === -1) {
    missed.push(questionId);
    localStorage.setItem('quiz_missed', JSON.stringify(missed));
  }
}

function getMissedIds() {
  try {
    return JSON.parse(localStorage.getItem('quiz_missed')) || [];
  } catch (e) {
    return [];
  }
}

function getStats() {
  try {
    return JSON.parse(localStorage.getItem('quiz_stats')) || { total: 0, correct: 0, incorrect: 0, topics: {} };
  } catch (e) {
    return { total: 0, correct: 0, incorrect: 0, topics: {} };
  }
}

function saveSession(sessionData) {
  var sessions = [];
  try {
    sessions = JSON.parse(localStorage.getItem('quiz_sessions')) || [];
  } catch (e) {
    sessions = [];
  }
  sessions.push(sessionData);
  if (sessions.length > 20) {
    sessions = sessions.slice(-20);
  }
  localStorage.setItem('quiz_sessions', JSON.stringify(sessions));
}

function getSessions() {
  try {
    return JSON.parse(localStorage.getItem('quiz_sessions')) || [];
  } catch (e) {
    return [];
  }
}

function clearStats() {
  localStorage.removeItem('quiz_stats');
  localStorage.removeItem('quiz_missed');
  localStorage.removeItem('quiz_current');
  localStorage.removeItem('quiz_sessions');
}

function saveCurrentState() {
  var state = {
    index: currentQuestionIndex,
    mode: currentMode,
    topic: currentTopic
  };
  localStorage.setItem('quiz_current', JSON.stringify(state));
}

function loadCurrentState() {
  try {
    var state = JSON.parse(localStorage.getItem('quiz_current'));
    if (state && typeof state.index === 'number') {
      return state;
    }
  } catch (e) {}
  return null;
}

function renderStats() {
  var cardContainer = document.getElementById('card-container');
  var statsContainer = document.getElementById('stats-container');

  if (cardContainer) cardContainer.style.display = 'none';
  if (statsContainer) {
    statsContainer.style.display = 'block';
  } else {
    return;
  }

  var stats = getStats();
  var total = stats.total || 0;
  var correct = stats.correct || 0;
  var incorrect = stats.incorrect || 0;
  var percent = total > 0 ? Math.round((correct / total) * 100) : 0;
  var topics = stats.topics || {};
  var sessions = getSessions();

  var barClass = '';
  if (percent >= 70) barClass = 'good';
  else if (percent >= 40) barClass = 'medium';
  else barClass = 'low';

  var topicNames = [];
  for (var key in topics) {
    if (topics.hasOwnProperty(key)) {
      topicNames.push(key);
    }
  }

  var topicRowsHTML = '';
  var worstTopic = null;
  var worstTopicErrors = 0;

  for (var i = 0; i < topicNames.length; i++) {
    var t = topics[topicNames[i]];
    var tTotal = t.total || 0;
    var tCorrect = t.correct || 0;
    var tPercent = tTotal > 0 ? Math.round((tCorrect / tTotal) * 100) : 0;
    var tErrors = t.incorrect || 0;

    if (tErrors > worstTopicErrors) {
      worstTopicErrors = tErrors;
      worstTopic = topicNames[i];
    }

    var fillClass = tPercent >= 70 ? 'good' : 'bad';
    topicRowsHTML +=
      '<div class="topic-stat">' +
        '<span class="topic-stat-name">' + topicNames[i] + '</span>' +
        '<div class="topic-stat-bar"><div class="topic-stat-fill ' + fillClass + '" style="width:' + tPercent + '%"></div></div>' +
        '<span class="topic-stat-score">' + tCorrect + '/' + tTotal + '</span>' +
      '</div>';
  }

  var sessionsRowsHTML = '';
  var reversedSessions = sessions.slice().reverse();
  for (var j = 0; j < reversedSessions.length; j++) {
    var s = reversedSessions[j];
    var sPercent = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
    var d = new Date(s.date);
    var dateStr = d.toLocaleDateString('ru-RU') + ' ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    sessionsRowsHTML +=
      '<tr>' +
        '<td>' + dateStr + '</td>' +
        '<td>' + s.total + '</td>' +
        '<td>' + (s.correct || 0) + '</td>' +
        '<td>' + sPercent + '%</td>' +
      '</tr>';
  }

  var worstHTML = '';
  if (worstTopic && worstTopicErrors > 0) {
    worstHTML = '<div class="problem-topic">⚠️ Самая проблемная тема: <strong>' + worstTopic + '</strong> (' + worstTopicErrors + ' ' + pluralize(worstTopicErrors, 'ошибка', 'ошибки', 'ошибок') + ')</div>';
  }

  statsContainer.innerHTML =
    '<div class="stats-card">' +
      '<h2>📊 Статистика</h2>' +
      '<div class="stats-grid">' +
        '<div class="stat-item"><div class="stat-value">' + total + '</div><div class="stat-label">Всего ответов</div></div>' +
        '<div class="stat-item correct"><div class="stat-value">' + correct + '</div><div class="stat-label">Правильных</div></div>' +
        '<div class="stat-item incorrect"><div class="stat-value">' + incorrect + '</div><div class="stat-label">Ошибок</div></div>' +
        '<div class="stat-item"><div class="stat-value">' + percent + '%</div><div class="stat-label">Точность</div></div>' +
      '</div>' +
      '<div class="stats-overall-bar">' +
        '<div class="progress-bar"><div class="progress-bar-fill ' + barClass + '" style="width:' + percent + '%"></div></div>' +
        '<div class="progress-label">' + percent + '% правильных ответов</div>' +
      '</div>' +
      worstHTML +
      '<div class="stats-section-title">📂 По темам</div>' +
      (topicRowsHTML || '<p style="color:#757575;font-size:0.9rem">Нет данных по темам</p>') +
      (sessions.length > 0 ?
        '<div class="stats-section-title">📅 История сессий</div>' +
        '<table class="sessions-table"><thead><tr><th>Дата</th><th>Всего</th><th>Правильно</th><th>%</th></tr></thead><tbody>' + sessionsRowsHTML + '</tbody></table>'
        : '') +
      '<div class="stats-buttons">' +
        '<button class="btn btn-primary" onclick="startQuiz(\'all\', null)">🔀 Все вопросы</button>' +
        '<button class="btn btn-outline" onclick="startQuiz(\'missed\', null)">🔁 Повторить ошибки</button>' +
        '<button class="btn btn-danger" onclick="if(confirm(\'Сбросить всю статистику?\')){clearStats();renderStats();}">🔄 Сбросить статистику</button>' +
      '</div>' +
    '</div>';
}

function pluralize(n, one, few, many) {
  var mod10 = n % 10;
  var mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
  return many;
}

window.renderStats = renderStats;
window.startQuiz = startQuiz;
