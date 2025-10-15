class TodoApp {
    constructor() {
        this.todosByDate = JSON.parse(localStorage.getItem('todosByDate')) || {};
        this.currentFilter = 'all';
        this.currentDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD 형식
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateDate();
        this.setupDatePicker();
        this.updateInputPlaceholder();
        this.render();
        this.updateStats();
    }

    setupEventListeners() {
        // 폼 제출 이벤트
        document.getElementById('todoForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addTodo();
        });

        // 필터 버튼 이벤트
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setFilter(e.target.dataset.filter);
            });
        });

        // 날짜 네비게이션 버튼 이벤트
        document.getElementById('prevDay').addEventListener('click', () => {
            this.changeDate(-1);
        });

        document.getElementById('nextDay').addEventListener('click', () => {
            this.changeDate(1);
        });

        // 날짜 선택기 이벤트
        document.getElementById('datePicker').addEventListener('change', (e) => {
            this.setCurrentDate(e.target.value);
        });
    }

    updateDate() {
        const selectedDate = new Date(this.currentDate);
        const today = new Date();
        const todayString = today.toISOString().split('T')[0];
        
        const options = { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            weekday: 'long'
        };
        
        let dateText = selectedDate.toLocaleDateString('ko-KR', options);
        let dateClass = 'date-display';
        
        // 날짜 구분 표시
        if (this.currentDate < todayString) {
            dateText += ' (과거)';
            dateClass += ' past-date';
        } else if (this.currentDate === todayString) {
            dateText += ' (오늘)';
            dateClass += ' today-date';
        } else {
            dateText += ' (미래)';
            dateClass += ' future-date';
        }
        
        const dateElement = document.getElementById('currentDate');
        dateElement.textContent = dateText;
        dateElement.className = dateClass;
    }

    setupDatePicker() {
        const datePicker = document.getElementById('datePicker');
        datePicker.value = this.currentDate;
        // 미래 날짜도 선택 가능하도록 제한 해제
    }

    changeDate(days) {
        const currentDate = new Date(this.currentDate);
        currentDate.setDate(currentDate.getDate() + days);
        const newDate = currentDate.toISOString().split('T')[0];
        
        // 미래 날짜도 선택 가능
        this.setCurrentDate(newDate);
    }

    setCurrentDate(dateString) {
        this.currentDate = dateString;
        document.getElementById('datePicker').value = dateString;
        this.updateDate();
        this.updateInputPlaceholder();
        this.render();
        this.updateStats();
    }

    updateInputPlaceholder() {
        const today = new Date();
        const todayString = today.toISOString().split('T')[0];
        const input = document.getElementById('todoInput');
        
        if (this.currentDate < todayString) {
            input.placeholder = '과거 날짜의 할일을 추가하세요...';
        } else if (this.currentDate === todayString) {
            input.placeholder = '오늘의 할일을 입력하세요...';
        } else {
            input.placeholder = '미래 일정을 입력하세요...';
        }
    }

    getCurrentTodos() {
        return this.todosByDate[this.currentDate] || [];
    }

    addTodo() {
        const input = document.getElementById('todoInput');
        const text = input.value.trim();
        
        if (text === '') return;

        const todo = {
            id: Date.now(),
            text: text,
            completed: false,
            createdAt: new Date().toISOString()
        };

        // 현재 날짜의 할일 목록에 추가
        if (!this.todosByDate[this.currentDate]) {
            this.todosByDate[this.currentDate] = [];
        }
        this.todosByDate[this.currentDate].unshift(todo);
        
        input.value = '';
        this.saveTodos();
        this.render();
        this.updateStats();
    }

    toggleTodo(id) {
        const todos = this.getCurrentTodos();
        const todo = todos.find(t => t.id === id);
        if (todo) {
            todo.completed = !todo.completed;
            this.saveTodos();
            this.render();
            this.updateStats();
        }
    }

    deleteTodo(id) {
        if (confirm('정말로 이 할일을 삭제하시겠습니까?')) {
            this.todosByDate[this.currentDate] = this.todosByDate[this.currentDate].filter(t => t.id !== id);
            this.saveTodos();
            this.render();
            this.updateStats();
        }
    }

    editTodo(id) {
        const todos = this.getCurrentTodos();
        const todo = todos.find(t => t.id === id);
        if (!todo) return;

        const newText = prompt('할일을 수정하세요:', todo.text);
        if (newText !== null && newText.trim() !== '') {
            todo.text = newText.trim();
            this.saveTodos();
            this.render();
        }
    }

    setFilter(filter) {
        this.currentFilter = filter;
        
        // 필터 버튼 활성화 상태 업데이트
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
        
        this.render();
    }

    getFilteredTodos() {
        const todos = this.getCurrentTodos();
        switch (this.currentFilter) {
            case 'active':
                return todos.filter(todo => !todo.completed);
            case 'completed':
                return todos.filter(todo => todo.completed);
            default:
                return todos;
        }
    }

    render() {
        const todoList = document.getElementById('todoList');
        const emptyState = document.getElementById('emptyState');
        const filteredTodos = this.getFilteredTodos();

        if (filteredTodos.length === 0) {
            todoList.innerHTML = '';
            this.updateEmptyState();
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';
        
        todoList.innerHTML = filteredTodos.map(todo => `
            <div class="todo-item ${todo.completed ? 'completed' : ''}">
                <div class="todo-checkbox ${todo.completed ? 'checked' : ''}" 
                     onclick="todoApp.toggleTodo(${todo.id})">
                    ${todo.completed ? '✓' : ''}
                </div>
                <div class="todo-text">${this.escapeHtml(todo.text)}</div>
                <div class="todo-actions">
                    <button class="action-btn edit" onclick="todoApp.editTodo(${todo.id})" title="수정">
                        ✏️
                    </button>
                    <button class="action-btn delete" onclick="todoApp.deleteTodo(${todo.id})" title="삭제">
                        🗑️
                    </button>
                </div>
            </div>
        `).join('');
    }

    updateStats() {
        const todos = this.getCurrentTodos();
        const total = todos.length;
        const completed = todos.filter(todo => todo.completed).length;
        const remaining = total - completed;

        document.getElementById('totalTodos').textContent = total;
        document.getElementById('completedTodos').textContent = completed;
        document.getElementById('remainingTodos').textContent = remaining;
    }

    saveTodos() {
        localStorage.setItem('todosByDate', JSON.stringify(this.todosByDate));
    }

    updateEmptyState() {
        const today = new Date();
        const todayString = today.toISOString().split('T')[0];
        const emptyState = document.getElementById('emptyState');
        
        let message = '';
        let icon = '🌸';
        
        if (this.currentDate < todayString) {
            message = '이 날짜에는 할일이 없었습니다.<br>과거의 기록을 확인해보세요!';
            icon = '📚';
        } else if (this.currentDate === todayString) {
            message = '아직 할일이 없습니다.<br>새로운 할일을 추가해보세요!';
            icon = '🌸';
        } else {
            message = '아직 계획된 일정이 없습니다.<br>미래 일정을 추가해보세요!';
            icon = '🚀';
        }
        
        emptyState.innerHTML = `
            <div class="empty-icon">${icon}</div>
            <p>${message}</p>
        `;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // 전체 완료/미완료 토글
    toggleAll() {
        const todos = this.getCurrentTodos();
        const allCompleted = todos.every(todo => todo.completed);
        todos.forEach(todo => {
            todo.completed = !allCompleted;
        });
        this.saveTodos();
        this.render();
        this.updateStats();
    }

    // 완료된 할일 모두 삭제
    clearCompleted() {
        if (confirm('완료된 모든 할일을 삭제하시겠습니까?')) {
            this.todosByDate[this.currentDate] = this.todosByDate[this.currentDate].filter(todo => !todo.completed);
            this.saveTodos();
            this.render();
            this.updateStats();
        }
    }
}

// 앱 초기화
const todoApp = new TodoApp();

// 키보드 단축키
document.addEventListener('keydown', (e) => {
    // Ctrl + Enter로 할일 추가
    if (e.ctrlKey && e.key === 'Enter') {
        document.getElementById('todoInput').focus();
    }
    
    // Escape로 입력 필드 비우기
    if (e.key === 'Escape') {
        document.getElementById('todoInput').value = '';
        document.getElementById('todoInput').blur();
    }
});

// 페이지 로드 시 입력 필드에 포커스
window.addEventListener('load', () => {
    document.getElementById('todoInput').focus();
});
