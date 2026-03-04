// البيانات
        let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        let habits = JSON.parse(localStorage.getItem('habits')) || [];
        let goals = JSON.parse(localStorage.getItem('goals')) || [];
        let notes = localStorage.getItem('dailyNotes') || '';
        let currentFilter = 'all';
        
        // المؤقت
        let timerInterval;
        let timerSeconds = 25 * 60;
        let isTimerRunning = false;

        // التهيئة
        window.onload = function() {
            updateDate();
            renderTasks();
            renderHabits();
            renderGoals();
            document.getElementById('dailyNotes').value = notes;
            
            // تحميل الملاحظات تلقائياً
            document.getElementById('dailyNotes').addEventListener('input', function(e) {
                localStorage.setItem('dailyNotes', e.target.value);
            });
        };

        function updateDate() {
            const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
            document.getElementById('currentDate').textContent = new Date().toLocaleDateString('ar-SA', options);
        }

        function showNotification(message) {
            const notif = document.getElementById('notification');
            notif.textContent = message;
            notif.style.display = 'block';
            setTimeout(() => notif.style.display = 'none', 3000);
        }

        // التبويبات
        function switchTab(tabName) {
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
            
            event.target.classList.add('active');
            document.getElementById(tabName).classList.add('active');
        }

        // المهام
        function addTask() {
            const input = document.getElementById('taskInput');
            const time = document.getElementById('taskTime');
            const category = document.getElementById('taskCategory');
            const priority = document.getElementById('taskPriority');
            
            if (!input.value.trim()) {
                showNotification('الرجاء إدخال المهمة');
                return;
            }

            const task = {
                id: Date.now(),
                text: input.value,
                time: time.value || '--:--',
                category: category.value,
                priority: priority.value,
                completed: false,
                date: new Date().toDateString()
            };

            tasks.push(task);
            tasks.sort((a, b) => a.time.localeCompare(b.time));
            
            input.value = '';
            time.value = '';
            saveTasks();
            showNotification('تم إضافة المهمة بنجاح!');
        }

        function toggleComplete(id) {
            const task = tasks.find(t => t.id === id);
            if (task) {
                task.completed = !task.completed;
                saveTasks();
                if (task.completed) showNotification('🎉 أحسنت! أكملت مهمة');
            }
        }

        function deleteTask(id) {
            tasks = tasks.filter(t => t.id !== id);
            saveTasks();
        }

        function filterTasks(filter) {
            currentFilter = filter;
            document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
            event.target.classList.add('active');
            renderTasks();
        }

        function renderTasks() {
            const list = document.getElementById('taskList');
            let filtered = tasks;
            
            if (currentFilter === 'active') filtered = tasks.filter(t => !t.completed);
            else if (currentFilter === 'completed') filtered = tasks.filter(t => t.completed);
            else if (['work', 'personal', 'health', 'study'].includes(currentFilter)) {
                filtered = tasks.filter(t => t.category === currentFilter);
            }

            if (filtered.length === 0) {
                list.innerHTML = '<div class="empty-state">لا توجد مهام</div>';
            } else {
                list.innerHTML = filtered.map(task => `
                    <li class="task-item ${task.completed ? 'completed' : ''} priority-${task.priority}">
                        <span class="task-time">${task.time}</span>
                        <span class="task-category category-${task.category}">${getCategoryName(task.category)}</span>
                        <span class="task-text">${task.text}</span>
                        <div class="actions">
                            <button class="btn-small btn-complete" onclick="toggleComplete(${task.id})">
                                ${task.completed ? '↩️' : '✓'}
                            </button>
                            <button class="btn-small btn-delete" onclick="deleteTask(${task.id})">🗑️</button>
                            
                        </div>
                    </li>
                `).join('');
            }
            updateStats();
        }

        function getCategoryName(cat) {
            const names = { work: 'عمل', personal: 'شخصي', health: 'صحة', study: 'دراسة', other: 'أخرى' };
            return names[cat] || cat;
        }

        // العادات
        function addHabit() {
            const input = document.getElementById('habitInput');
            if (!input.value.trim()) return;

            const habit = {
                id: Date.now(),
                name: input.value,
                streak: 0,
                lastChecked: null,
                history: []
            };

            habits.push(habit);
            saveHabits();
            input.value = '';
            showNotification('تم إضافة العادة!');
        }

        function toggleHabit(id) {
            const habit = habits.find(h => h.id === id);
            const today = new Date().toDateString();
            
            if (habit.lastChecked === today) {
                habit.streak--;
                habit.lastChecked = habit.history.pop() || null;
            } else {
                habit.streak++;
                habit.history.push(habit.lastChecked);
                habit.lastChecked = today;
                showNotification(`🔥 ${habit.name}: ${habit.streak} أيام متتالية!`);
            }
            saveHabits();
        }

        function renderHabits() {
            const list = document.getElementById('habitsList');
            if (habits.length === 0) {
                list.innerHTML = '<div class="empty-state">لا توجد عادات بعد</div>';
                return;
            }

            const today = new Date().toDateString();
            list.innerHTML = habits.map(habit => `
                <div class="habit-card">
                    <h3>${habit.name}</h3>
                    <div class="habit-streak">🔥 ${habit.streak}</div>
                    <div>يوم متتالي</div>
                    <button class="habit-check ${habit.lastChecked === today ? 'habit-checked' : ''}" 
                            onclick="toggleHabit(${habit.id})">
                        ${habit.lastChecked === today ? '✅ تم' : 'تحقق'}
                    </button>
                </div>
            `).join('');
            updateStats();
        }

        // المؤقت
        function setTimer(minutes) {
            pauseTimer();
            timerSeconds = minutes * 60;
            updateTimerDisplay();
        }

        function updateTimerDisplay() {
            const mins = Math.floor(timerSeconds / 60).toString().padStart(2, '0');
            const secs = (timerSeconds % 60).toString().padStart(2, '0');
            document.getElementById('timerDisplay').textContent = `${mins}:${secs}`;
        }

        function startTimer() {
            if (isTimerRunning) return;
            isTimerRunning = true;
            timerInterval = setInterval(() => {
                if (timerSeconds > 0) {
                    timerSeconds--;
                    updateTimerDisplay();
                } else {
                    pauseTimer();
                    showNotification('⏰ انتهى الوقت!');
                    alert('انتهى الوقت!');
                }
            }, 1000);
        }

        function pauseTimer() {
            isTimerRunning = false;
            clearInterval(timerInterval);
        }

        function resetTimer() {
            pauseTimer();
            timerSeconds = 30 * 60;
            updateTimerDisplay();
        }

        // الأهداف
        function addGoal() {
            const input = document.getElementById('goalInput');
            const target = document.getElementById('goalTarget');
            
            if (!input.value || !target.value) return;

            const goal = {
                id: Date.now(),
                name: input.value,
                target: parseInt(target.value),
                current: 0
            };

            goals.push(goal);
            saveGoals();
            input.value = '';
            target.value = '';
            showNotification('تم إضافة الهدف!');
        }

        function updateGoal(id, change) {
            const goal = goals.find(g => g.id === id);
            goal.current = Math.max(0, Math.min(goal.target, goal.current + change));
            saveGoals();
        }

        function deleteGoal(id) {
            goals = goals.filter(g => g.id !== id);
            saveGoals();
        }

        function renderGoals() {
            const list = document.getElementById('goalsList');
            if (goals.length === 0) {
                list.innerHTML = '<div class="empty-state">لا توجد أهداف بعد</div>';
                return;
            }

            list.innerHTML = goals.map(goal => {
                const percent = (goal.current / goal.target) * 100;
                return `
                    <div class="goal-item">
                        <span style="min-width: 100px;">${goal.name}</span>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${percent}%"></div>
                        </div>
                        <span>${goal.current}/${goal.target}</span>
                        <button class="btn-small" onclick="updateGoal(${goal.id}, 1)">+</button>
                        <button class="btn-small" onclick="updateGoal(${goal.id}, -1)">-</button>
                        <button class="btn-small btn-delete" onclick="deleteGoal(${goal.id})">🗑️</button>
                    </div>
                `;
            }).join('');
        }

        // الإحصائيات
        function updateStats() {
            const today = new Date().toDateString();
            const todayTasks = tasks.filter(t => t.date === today);
            
            document.getElementById('totalTasks').textContent = todayTasks.length;
            document.getElementById('completedTasks').textContent = todayTasks.filter(t => t.completed).length;
            document.getElementById('habitsStreak').textContent = habits.reduce((sum, h) => sum + h.streak, 0);
            
            const productivity = todayTasks.length > 0 
                ? Math.round((todayTasks.filter(t => t.completed).length / todayTasks.length) * 100) 
                : 0;
            document.getElementById('productivity').textContent = productivity + '%';
        }

        // الحفظ
        function saveTasks() {
            localStorage.setItem('tasks', JSON.stringify(tasks));
            renderTasks();
        }

        function saveHabits() {
            localStorage.setItem('habits', JSON.stringify(habits));
            renderHabits();
            updateStats();
        }

        function saveGoals() {
            localStorage.setItem('goals', JSON.stringify(goals));
            renderGoals();
        }

        // اختصارات لوحة المفاتيح
        document.addEventListener('keypress', function(e) {
            if (e.key === 'Enter' && document.activeElement.id === 'taskInput') addTask();
            if (e.key === 'Enter' && document.activeElement.id === 'habitInput') addHabit();
        });