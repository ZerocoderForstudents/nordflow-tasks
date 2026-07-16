const bcrypt = require('bcryptjs');
const { initDatabase } = require('./db');

async function seed() {
  const db = await initDatabase();
  require('./createTables')(db);

  console.log('Clearing existing data...');
  db.exec('DELETE FROM activity_log');
  db.exec('DELETE FROM comments');
  db.exec('DELETE FROM notifications');
  db.exec('DELETE FROM task_attachments');
  db.exec('DELETE FROM task_tags');
  db.exec('DELETE FROM tasks');
  db.exec('DELETE FROM project_members');
  db.exec('DELETE FROM projects');
  db.exec('DELETE FROM users');

  console.log('Seeding users...');
  const passwordHash = bcrypt.hashSync('password123', 10);

  const insertUser = db.prepare(
    'INSERT INTO users (email, password, first_name, last_name, role, position) VALUES (?, ?, ?, ?, ?, ?)'
  );

  const userData = [
    ['anna@nordflow.ru', passwordHash, 'Анна', 'Волкова', 'admin', 'Операционный директор'],
    ['maxim@nordflow.ru', passwordHash, 'Максим', 'Орлов', 'project_manager', 'Руководитель проекта'],
    ['elena@nordflow.ru', passwordHash, 'Елена', 'Соколова', 'employee', 'Дизайнер'],
    ['ilya@nordflow.ru', passwordHash, 'Илья', 'Морозов', 'employee', 'Frontend-разработчик'],
    ['victor@nordflow.ru', passwordHash, 'Виктор', 'Лебедев', 'employee', 'Backend-разработчик'],
    ['olga@nordflow.ru', passwordHash, 'Ольга', 'Крылова', 'employee', 'Маркетолог'],
    ['dmitry@nordflow.ru', passwordHash, 'Дмитрий', 'Фролов', 'employee', 'Тестировщик'],
    ['maria@nordflow.ru', passwordHash, 'Мария', 'Белова', 'employee', 'Аналитик']
  ];

  const userIds = {};
  for (const u of userData) {
    const result = insertUser.run(u[0], u[1], u[2], u[3], u[4], u[5]);
    userIds[u[3]] = result.lastInsertRowid;
  }
  console.log('Created 8 users');

  console.log('Seeding projects...');
  const insertProject = db.prepare(
    'INSERT INTO projects (name, description, status, manager_id, start_date, end_date) VALUES (?, ?, ?, ?, ?, ?)'
  );

  const projData = [
    ['Разработка сайта GreenStone', 'Полная разработка нового корпоративного сайта для клиента GreenStone.', 'active', userIds['Орлов'], '2024-01-15', '2024-06-30'],
    ['Запуск рекламной кампании NordFlow', 'Комплексная рекламная кампания для продвижения нового продукта NordFlow.', 'active', userIds['Волкова'], '2024-02-01', '2024-05-31'],
    ['Автоматизация отдела продаж', 'Внедрение CRM-системы и автоматизация бизнес-процессов отдела продаж.', 'planned', userIds['Орлов'], '2024-03-01', '2024-09-30']
  ];

  const pIds = {};
  for (const p of projData) {
    const result = insertProject.run(p[0], p[1], p[2], p[3], p[4], p[5]);
    pIds[p[0]] = result.lastInsertRowid;
  }
  console.log('Created 3 projects');

  console.log('Seeding project members...');
  const insertMember = db.prepare(
    'INSERT OR IGNORE INTO project_members (project_id, user_id, can_create_tasks) VALUES (?, ?, ?)'
  );

  const p1 = pIds['Разработка сайта GreenStone'];
  const p2 = pIds['Запуск рекламной кампании NordFlow'];
  const p3 = pIds['Автоматизация отдела продаж'];

  const greenStoneMembers = [userIds['Орлов'], userIds['Волкова'], userIds['Соколова'], userIds['Морозов'], userIds['Лебедев'], userIds['Фролов']];
  for (const uid of greenStoneMembers) insertMember.run(p1, uid, 1);

  const campaignMembers = [userIds['Волкова'], userIds['Орлов'], userIds['Крылова'], userIds['Белова']];
  for (const uid of campaignMembers) insertMember.run(p2, uid, 1);

  const autoMembers = [userIds['Орлов'], userIds['Волкова'], userIds['Лебедев'], userIds['Морозов'], userIds['Белова']];
  for (const uid of autoMembers) insertMember.run(p3, uid, 1);
  console.log('Created project members');

  console.log('Seeding tasks...');
  const insertTask = db.prepare(
    "INSERT INTO tasks (title, description, project_id, status, priority, assignee_id, reporter_id, deadline, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?), datetime('now', ?))"
  );

  const tasksData = [
    ['Дизайн главной страницы', 'Разработать макет главной страницы в Figma', p1, 'done', 'high', userIds['Соколова'], userIds['Орлов'], '2024-02-15', '-30 days', '-15 days'],
    ['Настройка хостинга', 'Настроить серверную инфраструктуру', p1, 'done', 'high', userIds['Лебедев'], userIds['Орлов'], '2024-02-20', '-28 days', '-20 days'],
    ['Вёрстка шаблона Главная', 'Адаптивная вёрстка главной страницы', p1, 'in_progress', 'high', userIds['Морозов'], userIds['Орлов'], '2024-03-01', '-25 days', '-2 days'],
    ['Интеграция с CMS', 'Настроить интеграцию с CMS', p1, 'planned', 'critical', userIds['Лебедев'], userIds['Орлов'], '2024-03-15', '-20 days', '-20 days'],
    ['Дизайн страницы О компании', 'Дизайн внутренней страницы', p1, 'in_progress', 'medium', userIds['Соколова'], userIds['Орлов'], '2024-03-10', '-18 days', '-5 days'],
    ['Вёрстка страницы Контакты', 'Адаптивная вёрстка страницы контактов', p1, 'planned', 'medium', userIds['Морозов'], userIds['Орлов'], '2024-03-20', '-15 days', '-15 days'],
    ['SEO-оптимизация', 'Настроить мета-теги и структуру', p1, 'backlog', 'medium', userIds['Белова'], userIds['Орлов'], '2024-04-01', '-10 days', '-10 days'],
    ['Тестирование формы', 'Проверить форму обратной связи', p1, 'backlog', 'low', userIds['Фролов'], userIds['Орлов'], '2024-04-10', '-8 days', '-8 days'],
    ['Страница Портфолио', 'Дизайн и вёрстка портфолио', p1, 'backlog', 'medium', userIds['Соколова'], userIds['Орлов'], '2024-04-15', '-5 days', '-5 days'],
    ['Финальное тестирование', 'Комплексное тестирование сайта', p1, 'backlog', 'critical', userIds['Фролов'], userIds['Орлов'], '2024-05-01', '-3 days', '-3 days'],
    ['Маркетинговая стратегия', 'Стратегия продвижения продукта', p2, 'done', 'critical', userIds['Крылова'], userIds['Волкова'], '2024-02-28', '-25 days', '-10 days'],
    ['Дизайн рекламных баннеров', 'Создать рекламные баннеры', p2, 'done', 'high', userIds['Соколова'], userIds['Волкова'], '2024-03-05', '-22 days', '-8 days'],
    ['Настройка рекламных кампаний', 'Запустить рекламу в Яндекс.Директ и Google Ads', p2, 'in_progress', 'high', userIds['Крылова'], userIds['Волкова'], '2024-03-15', '-20 days', '-3 days'],
    ['Контент для соцсетей', 'Контент-план и публикации', p2, 'in_progress', 'medium', userIds['Крылова'], userIds['Волкова'], '2024-03-20', '-18 days', '-2 days'],
    ['Аналитика конверсии', 'Отслеживание конверсий', p2, 'planned', 'high', userIds['Белова'], userIds['Волкова'], '2024-03-25', '-15 days', '-15 days'],
    ['Промо-видео', 'Снять промо-видео о продукте', p2, 'backlog', 'medium', userIds['Соколова'], userIds['Волкова'], '2024-04-01', '-10 days', '-10 days'],
    ['Email-рассылка', 'Настроить промо-рассылки', p2, 'backlog', 'low', userIds['Крылова'], userIds['Волкова'], '2024-04-05', '-8 days', '-8 days'],
    ['Отчёт по результатам', 'Итоговый отчёт кампании', p2, 'backlog', 'medium', userIds['Белова'], userIds['Волкова'], '2024-05-15', '-3 days', '-3 days'],
    ['Анализ процессов', 'Документирование бизнес-процессов', p3, 'done', 'high', userIds['Белова'], userIds['Орлов'], '2024-03-15', '-30 days', '-15 days'],
    ['Выбор CRM', 'Анализ и выбор CRM-системы', p3, 'done', 'critical', userIds['Орлов'], userIds['Орлов'], '2024-03-20', '-28 days', '-12 days'],
    ['Настройка CRM', 'Установить и настроить CRM', p3, 'in_progress', 'high', userIds['Лебедев'], userIds['Орлов'], '2024-04-15', '-20 days', '-5 days'],
    ['Интеграция с почтой', 'Интеграция CRM с корпоративной почтой', p3, 'planned', 'medium', userIds['Лебедев'], userIds['Орлов'], '2024-04-30', '-18 days', '-18 days'],
    ['Обучение сотрудников', 'Тренинги для отдела продаж', p3, 'planned', 'high', userIds['Орлов'], userIds['Орлов'], '2024-05-15', '-15 days', '-15 days'],
    ['Автоматизация отчётов', 'Генерация отчётов по продажам', p3, 'backlog', 'medium', userIds['Морозов'], userIds['Орлов'], '2024-05-30', '-10 days', '-10 days'],
    ['Тестирование системы', 'Полное тестирование CRM', p3, 'backlog', 'high', userIds['Фролов'], userIds['Орлов'], '2024-06-10', '-5 days', '-5 days']
  ];

  const tIds = [];
  for (const t of tasksData) {
    const result = insertTask.run(t[0], t[1], t[2], t[3], t[4], t[5], t[6], t[7], t[8], t[9]);
    tIds.push(result.lastInsertRowid);
  }
  console.log('Created ' + tIds.length + ' tasks');

  console.log('Seeding tags...');
  const insertTag = db.prepare('INSERT INTO task_tags (task_id, tag) VALUES (?, ?)');
  const tagData = [
    [0, 'дизайн'], [0, 'figma'], [1, 'инфраструктура'], [1, 'сервер'],
    [2, 'вёрстка'], [2, 'html/css'], [3, 'backend'], [3, 'cms'],
    [4, 'дизайн'], [5, 'вёрстка'], [6, 'seo'], [7, 'тестирование'],
    [8, 'дизайн'], [9, 'тестирование'], [10, 'маркетинг'], [10, 'стратегия'],
    [11, 'дизайн'], [12, 'реклама'], [13, 'контент'], [13, 'соцсети'],
    [14, 'аналитика'], [15, 'видео'], [16, 'email'], [17, 'отчёт'],
    [18, 'аналитика'], [19, 'выбор'], [20, 'crm'], [20, 'настройка'],
    [21, 'интеграция'], [22, 'обучение'], [23, 'автоматизация'], [24, 'тестирование']
  ];
  for (const [idx, tag] of tagData) {
    insertTag.run(tIds[idx], tag);
  }
  console.log('Created tags');

  console.log('Seeding comments...');
  const insertComment = db.prepare(
    "INSERT INTO comments (task_id, user_id, content, created_at, updated_at) VALUES (?, ?, ?, datetime('now', ?), NULL)"
  );
  const commentData = [
    [2, userIds['Орлов'], 'Макет главной страницы уже готов, можно начинать вёрстку.', '-5 days'],
    [2, userIds['Морозов'], 'Понял, приступаю. Нужен ли отдельный макет для мобильной версии?', '-4 days'],
    [2, userIds['Орлов'], 'Да, сделайте отдельный макет для мобильной версии.', '-3 days'],
    [0, userIds['Волкова'], 'Отличная работа над макетом! Заказчик доволен.', '-10 days'],
    [3, userIds['Лебедев'], 'Начал работу над интеграцией. Изучил документацию CMS.', '-8 days'],
    [4, userIds['Соколова'], 'Макет готов, отправила на согласование заказчику.', '-5 days'],
    [10, userIds['Крылова'], 'Стратегия утверждена. Приступаю к реализации.', '-10 days'],
    [12, userIds['Крылова'], 'Кампании настроены, запущены тестовые показы.', '-3 days'],
    [18, userIds['Белова'], 'Анализ завершён. Цикл продаж - 45 дней, 60% сделок теряется на квалификации.', '-15 days'],
    [20, userIds['Лебедев'], 'CRM установлена, начинаю настройку.', '-5 days'],
    [22, userIds['Орлов'], 'Обучение запланировано на следующую неделю.', '-8 days']
  ];
  for (const c of commentData) {
    insertComment.run(c[0], c[1], c[2], c[3]);
  }
  console.log('Created comments');

  console.log('Seeding activity log...');
  const insertActivity = db.prepare(
    "INSERT INTO activity_log (task_id, user_id, action, details, created_at) VALUES (?, ?, ?, ?, datetime('now', ?))"
  );
  const activityData = [
    [0, userIds['Орлов'], 'created', 'Task created', '-30 days'],
    [0, userIds['Орлов'], 'assigned', 'Assigned to Елена Соколова', '-30 days'],
    [0, userIds['Соколова'], 'status_changed', 'Status changed to in_progress', '-28 days'],
    [0, userIds['Соколова'], 'status_changed', 'Status changed to done', '-15 days'],
    [2, userIds['Орлов'], 'created', 'Task created', '-25 days'],
    [2, userIds['Орлов'], 'assigned', 'Assigned to Илья Морозов', '-25 days'],
    [2, userIds['Морозов'], 'status_changed', 'Status changed to in_progress', '-2 days'],
    [3, userIds['Орлов'], 'created', 'Task created', '-20 days'],
    [3, userIds['Орлов'], 'assigned', 'Assigned to Виктор Лебедев', '-20 days'],
    [10, userIds['Волкова'], 'created', 'Task created', '-25 days'],
    [10, userIds['Волкова'], 'assigned', 'Assigned to Ольга Крылова', '-25 days'],
    [10, userIds['Крылова'], 'status_changed', 'Status changed to in_progress', '-20 days'],
    [10, userIds['Крылова'], 'status_changed', 'Status changed to done', '-10 days'],
    [18, userIds['Орлов'], 'created', 'Task created', '-30 days'],
    [18, userIds['Орлов'], 'assigned', 'Assigned to Мария Белова', '-30 days'],
    [18, userIds['Белова'], 'status_changed', 'Status changed to in_progress', '-25 days'],
    [18, userIds['Белова'], 'status_changed', 'Status changed to done', '-15 days'],
    [20, userIds['Орлов'], 'created', 'Task created', '-20 days'],
    [20, userIds['Орлов'], 'assigned', 'Assigned to Виктор Лебедев', '-20 days'],
    [20, userIds['Лебедев'], 'status_changed', 'Status changed to in_progress', '-5 days']
  ];
  for (const a of activityData) {
    insertActivity.run(a[0], a[1], a[2], a[3], a[4]);
  }
  console.log('Created activity log entries');

  console.log('Seeding notifications...');
  const insertNotification = db.prepare(
    "INSERT INTO notifications (user_id, type, title, message, task_id, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, datetime('now', ?))"
  );
  const notifData = [
    [userIds['Соколова'], 'task_assigned', 'New task assigned', 'You have been assigned to task "Дизайн главной страницы"', tIds[0], 1, '-30 days'],
    [userIds['Морозов'], 'task_assigned', 'New task assigned', 'You have been assigned to task "Вёрстка шаблона Главная"', tIds[2], 0, '-25 days'],
    [userIds['Лебедев'], 'task_assigned', 'New task assigned', 'You have been assigned to task "Интеграция с CMS"', tIds[3], 0, '-20 days'],
    [userIds['Крылова'], 'new_comment', 'New comment', 'Максим Орлов commented on task "Вёрстка шаблона Главная"', tIds[2], 0, '-5 days'],
    [userIds['Лебедев'], 'status_changed', 'Status updated', 'Task "Настройка CRM" changed to in_progress', tIds[20], 0, '-5 days']
  ];
  for (const n of notifData) {
    insertNotification.run(n[0], n[1], n[2], n[3], n[4], n[5], n[6]);
  }
  console.log('Created notifications');

  console.log('\nSeed completed successfully!');
  console.log('\nDemo credentials:');
  console.log('Admin: anna@nordflow.ru / password123');
  console.log('Manager: maxim@nordflow.ru / password123');
  console.log('Employee: elena@nordflow.ru / password123');
  console.log('Employee: ilya@nordflow.ru / password123');
  console.log('Employee: victor@nordflow.ru / password123');
  console.log('Employee: olga@nordflow.ru / password123');
  console.log('Employee: dmitry@nordflow.ru / password123');
  console.log('Employee: maria@nordflow.ru / password123');
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
