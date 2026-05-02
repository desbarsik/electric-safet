let currentQuestionIndex = 0;
let selectedAnswers = [];
let isAnswered = false;
let currentMode = 'all';
let currentTopic = null;
let currentQuestions = [];
let sessionCorrect = 0;
let sessionIncorrect = 0;

function getDisplayQuestions() {
  if (currentMode === 'all') {
    return shuffleArray([...questions]);
  }
  if (currentMode === 'missed') {
    const missedIds = getMissedIds();
    return questions.filter(function(q) { return missedIds.indexOf(q.id) !== -1; });
  }
  if (currentMode === 'topic') {
    return questions.filter(function(q) { return q.topic === currentTopic; });
  }
  return [];
}

function shuffleArray(arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
  }
  return a;
}

function buildCardHTML(question, index, total) {
  var imageHTML = '';
  if (question.image) {
    imageHTML = '<div class="card-image"><img src="' + question.image + '" alt="Изображение к вопросу"></div>';
  }

  var optionsHTML = '';
  for (var i = 0; i < question.options.length; i++) {
    optionsHTML +=
      '<div class="card-option" data-index="' + i + '" onclick="selectOption(' + i + ')">' +
        '<span class="checkbox"></span>' +
        '<span>' + question.options[i] + '</span>' +
      '</div>';
  }

  return '<div class="card">' +
    '<div class="card-header">' +
      '<span class="card-topic">' + question.topic + '</span>' +
      '<span class="card-progress">Вопрос ' + (index + 1) + ' из ' + total + '</span>' +
    '</div>' +
    '<div class="card-question">' + question.question + '</div>' +
    imageHTML +
    '<div class="card-options">' + optionsHTML + '</div>' +
    '<div class="card-buttons">' +
      '<button class="btn btn-primary" id="btn-check" onclick="checkAnswer()">Проверить</button>' +
      '<button class="btn btn-outline" id="btn-skip" onclick="skipQuestion()">Пропустить</button>' +
    '</div>' +
    '<div class="explanation" id="explanation-block" style="display:none"></div>' +
    '<div class="card-buttons" id="next-btn-block" style="display:none">' +
      '<button class="btn btn-primary" onclick="nextQuestion()">Далее →</button>' +
    '</div>' +
  '</div>';
}

function renderQuestion(index) {
  var container = document.getElementById('card-container');
  if (currentQuestions.length === 0) {
    container.innerHTML = '<div class="empty-message"><p>Нет вопросов для отображения.</p></div>';
    return;
  }

  if (index >= currentQuestions.length) {
    endSession();
    return;
  }

  var question = currentQuestions[index];
  container.innerHTML = buildCardHTML(question, index, currentQuestions.length);
  selectedAnswers = [];
  isAnswered = false;
  saveCurrentState();
}

function selectOption(index) {
  if (isAnswered) return;

  var pos = selectedAnswers.indexOf(index);
  if (pos === -1) {
    selectedAnswers.push(index);
  } else {
    selectedAnswers.splice(pos, 1);
  }

  var options = document.querySelectorAll('.card-option');
  for (var i = 0; i < options.length; i++) {
    if (selectedAnswers.indexOf(i) !== -1) {
      options[i].classList.add('selected');
    } else {
      options[i].classList.remove('selected');
    }
  }
}

function arraysEqual(a, b) {
  var sa = a.slice().sort(function(x, y) { return x - y; });
  var sb = b.slice().sort(function(x, y) { return x - y; });
  if (sa.length !== sb.length) return false;
  for (var i = 0; i < sa.length; i++) {
    if (sa[i] !== sb[i]) return false;
  }
  return true;
}

function checkAnswer() {
  if (isAnswered) return;

  if (selectedAnswers.length === 0) {
    var container = document.getElementById('card-container');
    var existing = container.querySelector('.explanation');
    if (existing) {
      existing.style.display = 'block';
      existing.innerHTML = '<span style="color:#f44336">⚠️ Выберите хотя бы один вариант ответа!</span>';
    }
    return;
  }

  var question = currentQuestions[currentQuestionIndex];
  var correctAnswers = question.correct;
  var isCorrect = arraysEqual(selectedAnswers, correctAnswers);

  var options = document.querySelectorAll('.card-option');
  for (var i = 0; i < options.length; i++) {
    options[i].classList.add('disabled');
    var isOptionCorrect = (correctAnswers.indexOf(i) !== -1);
    var isOptionSelected = (selectedAnswers.indexOf(i) !== -1);

    if (isOptionCorrect) {
      options[i].classList.add('correct');
    }
    if (isOptionSelected && !isOptionCorrect) {
      options[i].classList.add('incorrect');
    }
  }

  var explanationBlock = document.getElementById('explanation-block');
  if (explanationBlock) {
    explanationBlock.style.display = 'block';
    if (isCorrect) {
      explanationBlock.innerHTML =
        '<span class="result-icon">✅ </span><strong>Правильно!</strong><br><br>' +
        '<span>' + question.explanation + '</span>';
    } else {
      explanationBlock.innerHTML =
        '<span class="result-icon">❌ </span><strong>Неправильно</strong><br><br>' +
        '<span>' + question.explanation + '</span>';
    }
  }

  var btnCheck = document.getElementById('btn-check');
  var btnSkip = document.getElementById('btn-skip');
  var nextBlock = document.getElementById('next-btn-block');
  if (btnCheck) btnCheck.style.display = 'none';
  if (btnSkip) btnSkip.style.display = 'none';
  if (nextBlock) nextBlock.style.display = 'flex';

  isAnswered = true;
  if (isCorrect) {
    sessionCorrect++;
  } else {
    sessionIncorrect++;
  }
  saveAnswer(isCorrect, question);
  if (!isCorrect) {
    saveMissed(question.id);
  }
  saveCurrentState();
}

function skipQuestion() {
  if (isAnswered) return;
  var question = currentQuestions[currentQuestionIndex];
  sessionIncorrect++;
  saveAnswer(false, question);
  saveMissed(question.id);
  saveCurrentState();
  currentQuestionIndex++;
  renderQuestion(currentQuestionIndex);
}

function nextQuestion() {
  currentQuestionIndex++;
  renderQuestion(currentQuestionIndex);
}

function endSession() {
  var sessionData = {
    date: new Date().toISOString(),
    total: sessionCorrect + sessionIncorrect,
    correct: sessionCorrect,
    incorrect: sessionIncorrect
  };
  saveSession(sessionData);

  var container = document.getElementById('card-container');
  container.innerHTML =
    '<div class="card completion">' +
      '<h2>🎉 Сессия завершена!</h2>' +
      '<p>Вы ответили на все вопросы в этом режиме.</p>' +
      '<button class="btn btn-primary" onclick="renderStats()">📊 Посмотреть статистику</button>' +
      '<button class="btn btn-outline" style="margin-left:10px" onclick="startQuiz(\'all\', null)">🔀 Начать заново</button>' +
    '</div>';
  saveCurrentState();
}

function startQuiz(mode, topic) {
  currentMode = mode;
  currentTopic = topic;
  currentQuestions = getDisplayQuestions();
  currentQuestionIndex = 0;
  selectedAnswers = [];
  isAnswered = false;
  sessionCorrect = 0;
  sessionIncorrect = 0;

  var statsContainer = document.getElementById('stats-container');
  var cardContainer = document.getElementById('card-container');
  if (statsContainer) statsContainer.style.display = 'none';
  if (cardContainer) cardContainer.style.display = 'block';

  var sidebar = document.getElementById('sidebar');
  var overlay = document.getElementById('overlay');
  if (sidebar) sidebar.classList.remove('open');
  if (overlay) overlay.classList.remove('visible');

  if (currentQuestions.length === 0) {
    var msg = (mode === 'missed') ? 'У вас пока нет ошибочных вопросов. Ответьте на несколько вопросов, чтобы здесь что-то появилось.' : 'Нет вопросов по выбранным критериям.';
    if (cardContainer) {
      cardContainer.innerHTML = '<div class="empty-message"><p>' + msg + '</p><button class="btn btn-primary" onclick="startQuiz(\'all\', null)">🔀 Все вопросы</button></div>';
    }
    return;
  }

  renderQuestion(0);
}

function setupNavigation() {
  var menuToggle = document.getElementById('menu-toggle');
  var sidebar = document.getElementById('sidebar');
  var overlay = document.getElementById('overlay');
  var sidebarClose = document.getElementById('sidebar-close');
  var btnStats = document.getElementById('btn-stats');

  if (menuToggle && sidebar) {
    menuToggle.onclick = function() {
      sidebar.classList.add('open');
      if (overlay) overlay.classList.add('visible');
    };
  }

  if (sidebarClose && sidebar) {
    sidebarClose.onclick = function() {
      sidebar.classList.remove('open');
      if (overlay) overlay.classList.remove('visible');
    };
  }

  if (overlay) {
    overlay.onclick = function() {
      sidebar.classList.remove('open');
      overlay.classList.remove('visible');
    };
  }

  if (btnStats) {
    btnStats.onclick = function() { renderStats(); };
  }

  var menuItems = document.querySelectorAll('.menu-item');
  for (var i = 0; i < menuItems.length; i++) {
    (function(item) {
      item.onclick = function() {
        var action = item.getAttribute('data-action');
        if (action === 'all') {
          startQuiz('all', null);
        } else if (action === 'missed') {
          startQuiz('missed', null);
        } else if (action === 'topics') {
          showTopicMenu();
        } else if (action === 'stats') {
          renderStats();
        } else if (action === 'reset') {
          if (confirm('Вы уверены, что хотите сбросить весь прогресс и статистику? Это действие необратимо.')) {
            clearStats();
            startQuiz('all', null);
          }
        }
      };
    })(menuItems[i]);
  }
}

function showTopicMenu() {
  var topics = {};
  for (var i = 0; i < questions.length; i++) {
    if (!topics[questions[i].topic]) {
      topics[questions[i].topic] = 0;
    }
    topics[questions[i].topic]++;
  }

  var submenu = document.getElementById('topic-submenu');
  if (!submenu) return;

  var html = '<div style="font-size:0.85rem;color:rgba(255,255,255,0.6);padding:8px 20px 4px">Выберите тему:</div>';
  var topicNames = Object.keys(topics);
  for (var i = 0; i < topicNames.length; i++) {
    var name = topicNames[i];
    var count = topics[name];
    html += '<button class="menu-item" data-topic="' + name + '">📘 ' + name + ' (' + count + ')</button>';
  }
  submenu.innerHTML = html;
  submenu.style.display = 'block';

  var topicButtons = submenu.querySelectorAll('.menu-item');
  for (var j = 0; j < topicButtons.length; j++) {
    (function(btn) {
      btn.onclick = function() {
        startQuiz('topic', btn.getAttribute('data-topic'));
      };
    })(topicButtons[j]);
  }
}

document.addEventListener('DOMContentLoaded', function() {
  setupNavigation();

  var savedState = loadCurrentState();
  if (savedState) {
    currentMode = savedState.mode || 'all';
    currentTopic = savedState.topic || null;
    currentQuestions = getDisplayQuestions();
    currentQuestionIndex = savedState.index || 0;

    if (currentQuestionIndex >= currentQuestions.length) {
      currentQuestionIndex = 0;
    }

    var cardContainer = document.getElementById('card-container');
    var statsContainer = document.getElementById('stats-container');
    if (cardContainer) cardContainer.style.display = 'block';
    if (statsContainer) statsContainer.style.display = 'none';
    renderQuestion(currentQuestionIndex);
  } else {
    startQuiz('all', null);
  }
});
