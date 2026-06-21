// In-app user guide content. Plain-language descriptions of every feature,
// grouped into sections. Rendered by HelpModal based on the UI language.

export const GUIDE = {
  ru: [
    {
      icon: '🚀',
      title: 'С чего начать',
      items: [
        { name: 'Что это', desc: 'NEXUS — командный центр с несколькими ИИ-агентами. У каждого свой характер и навыки. Ты переключаешься между ними и общаешься в чате.' },
        { name: 'API-ключ', desc: 'Чтобы агенты отвечали, нужен ключ Anthropic. Вставь его в ⚙ Настройки → API-ключи. Хранится зашифрованным только у тебя.' },
        { name: 'Первое сообщение', desc: 'Выбери агента слева, напиши вопрос внизу и нажми ↑ (или Enter). Агент ответит, текст «печатается» плавно.' }
      ]
    },
    {
      icon: '🤖',
      title: 'Агенты',
      items: [
        { name: 'Переключение', desc: 'Нажми на агента в левой панели — откроется его чат. ATLAS разбирает стартапы по данным TrustMRR, NOVA — честный советник.' },
        { name: 'Об агентах', desc: 'Кнопка «ℹ️ Об агентах» — краткий справочник: кто за что отвечает. Клик по карточке переключает на агента.' },
        { name: 'Новый агент', desc: 'Кнопка «＋ Новый агент» — создаёшь своего: имя, цвет или картинку-аватар, системный промпт (характер), инструменты.' },
        { name: 'Изменить агента', desc: 'В правой панели — «✎ Изменить агента». Можно править любого, включая ATLAS и NOVA. Имя, цвет, промпт, память, базу знаний.' },
        { name: 'Порядок', desc: 'Агентов в списке можно перетаскивать мышкой, меняя порядок.' },
        { name: 'Передача диалога ⇄', desc: 'Кнопка ⇄ в шапке чата передаёт текущий разговор другому агенту — вся история сохраняется, отвечать дальше будет он.' }
      ]
    },
    {
      icon: '💬',
      title: 'Чаты и диалоги',
      items: [
        { name: 'Несколько чатов', desc: 'У каждого агента может быть много отдельных диалогов. ＋ в шапке — новый чат. Кнопка «💬 ▾» — список всех чатов агента.' },
        { name: 'Авто-название', desc: 'После первого ответа чат сам получает короткое название по смыслу.' },
        { name: 'Закрепить 📌', desc: 'Важные чаты можно закрепить — они всплывают наверх списка.' },
        { name: 'Папки 📁', desc: 'Чаты можно раскладывать по папкам: задаёшь имя папки, и они группируются.' },
        { name: 'Переименовать / удалить', desc: 'В меню чатов: ✎ переименовать, 🗑 удалить.' },
        { name: 'Экспорт ⬇', desc: 'Любой чат можно сохранить в файл Markdown (.md) для бэкапа или пересылки.' },
        { name: 'Черновик', desc: 'Если начал печатать, но не отправил — текст сохранится. Переключишься и вернёшься — он на месте.' }
      ]
    },
    {
      icon: '✍️',
      title: 'Действия с сообщениями',
      items: [
        { name: 'Копировать ⧉', desc: 'Скопировать текст любого сообщения одной кнопкой.' },
        { name: 'Заново ↻', desc: 'Перегенерировать ответ агента (получить другой вариант).' },
        { name: 'Другой моделью ⇄', desc: 'Перегенерировать тот же вопрос другой моделью (например, умнее на Opus) — разово.' },
        { name: 'Изменить ✎', desc: 'Своё сообщение можно отредактировать и переотправить — всё, что было после, заменится.' },
        { name: 'Закладка ☆', desc: 'Отметить важный ответ звёздочкой. Все закладки — в одном списке (Ctrl+K → Закладки).' },
        { name: 'Продолжить ⏵', desc: 'Если нажал «Стоп», ответ можно дописать с того же места кнопкой «Продолжить».' }
      ]
    },
    {
      icon: '⌨️',
      title: 'Поле ввода (кнопки слева)',
      items: [
        { name: '⚡ Шаблоны', desc: 'Готовые команды: «Кратко изложить», «Перевести», «Плюсы и минусы» и др. Можно вызвать, набрав «/».' },
        { name: '📎 Вложения', desc: 'Прикрепить картинку, PDF или текстовый файл. Также можно перетащить файл мышкой или вставить картинку через Ctrl+V.' },
        { name: '🪑 Круглый стол', desc: 'Один вопрос — все агенты отвечают сразу, колонками рядом. Потом можно «🪄 Свести воедино» (общий ответ), «↻ Ещё раунд» или «→ Открыть в чате» любой ответ.' },
        { name: '🤝 Позвать на помощь', desc: 'Прямо в текущем чате позвать другого агента: он посмотрит на диалог и поможет своим взглядом.' },
        { name: '🎙 Голос', desc: 'Надиктовать сообщение голосом (если в системе доступно распознавание речи).' },
        { name: '@ Упоминание', desc: 'Напиши @Имя в тексте — на это сообщение ответит упомянутый агент, как гость.' },
        { name: 'Формат ответа', desc: 'Над полем — «Формат»: Авто / Таблица / Статья / Список / По шагам / Кратко. Управляет видом ответа и запоминается для каждого чата.' },
        { name: 'Модель', desc: 'Над полем — «Модель»: Haiku (дёшево/быстро), Sonnet (баланс), Opus (умнее). Выбор отдельный для каждого чата.' }
      ]
    },
    {
      icon: '🧠',
      title: 'Что умеют агенты',
      items: [
        { name: 'Веб-поиск 🌐', desc: 'Агенты могут искать свежую информацию в интернете. Включается в ⚙ Настройки (тарифицируется отдельно).' },
        { name: 'Инструменты TrustMRR', desc: 'ATLAS тянет реальные данные о доходах стартапов: рейтинг, разбор, поиск, сравнение, фильтр по стране/категории.' },
        { name: 'Память', desc: 'В редакторе агента — «Память»: факты, которые агент помнит всегда (напр. «мой продукт — X»).' },
        { name: 'База знаний', desc: 'Загрузи документы один раз — агент учитывает их в каждом чате, не нужно прикреплять заново.' },
        { name: 'Свои инструменты (API)', desc: 'Подключи агенту свой источник данных: имя, URL с {query}, метод. Агент сам вызовет его, когда нужно.' },
        { name: 'Графики и схемы', desc: 'Агент может рисовать столбчатые графики, математические формулы и блок-схемы прямо в ответе.' }
      ]
    },
    {
      icon: '🔎',
      title: 'Поиск и организация',
      items: [
        { name: 'Поиск по всем чатам', desc: 'Строка «Поиск по всем чатам» в левой панели ищет по всем агентам и диалогам сразу. Клик по результату — переход в тот чат.' },
        { name: 'Закладки ★', desc: 'Все отмеченные ответы в одном месте (Ctrl+K → Закладки). Клик — переход к диалогу.' },
        { name: 'Поиск внутри агента', desc: 'В меню чатов (💬 ▾) есть строка поиска по чатам текущего агента.' }
      ]
    },
    {
      icon: '⚙️',
      title: 'Настройки',
      items: [
        { name: 'API-ключи', desc: 'Ключ Anthropic (обязательно) и TrustMRR (для ATLAS). Хранятся зашифрованными.' },
        { name: 'Модель по умолчанию', desc: 'Модель, температура (креативность) и макс. длина ответа для новых чатов.' },
        { name: 'Тема и язык', desc: 'Тёмная/светлая тема и язык интерфейса (русский/английский). Агенты отвечают на языке интерфейса.' },
        { name: 'Экспорт / импорт', desc: 'Сохранить всё (агентов, диалоги, настройки) в один файл JSON и восстановить при необходимости.' }
      ]
    },
    {
      icon: '⚡',
      title: 'Команды и горячие клавиши',
      items: [
        { name: 'Ctrl + K', desc: 'Палитра команд и быстрый переход к агентам. Внутри: Закладки, Об агентах, Веб-поиск вкл/выкл, Экспорт.' },
        { name: 'Кнопка «Навигация»', desc: 'То же, что Ctrl+K, но кнопкой — для тех, кому удобнее мышкой.' },
        { name: 'Ctrl + N', desc: 'Новый чат с текущим агентом.' },
        { name: 'Ctrl + 1…9', desc: 'Быстрое переключение между агентами по номеру в списке.' },
        { name: 'Enter / Shift+Enter', desc: 'Enter — отправить сообщение. Shift+Enter — перенос строки.' },
        { name: 'Ctrl + V', desc: 'Вставить картинку из буфера прямо в поле ввода.' },
        { name: 'Размер панелей', desc: 'Границы левой и правой панелей можно тянуть мышкой, подгоняя ширину. Стрелочки сворачивают панели.' }
      ]
    },
    {
      icon: '📊',
      title: 'Контекст и расходы',
      items: [
        { name: 'Счётчик стоимости', desc: 'Внизу справа — примерные траты и токены по текущему агенту.' },
        { name: 'Размер контекста', desc: 'Показывает, насколько «длинный» стал диалог. Чем больше — тем дороже и медленнее ответы.' },
        { name: 'Сжать 🗜', desc: 'Когда диалог разросся — кнопка «Сжать» свернёт старые сообщения в краткое содержание, сэкономив токены.' },
        { name: 'Повтор при ошибке', desc: 'Если API временно недоступен, приложение само переотправит запрос с задержкой — нажимать ничего не надо.' }
      ]
    }
  ],
  en: [
    {
      icon: '🚀',
      title: 'Getting started',
      items: [
        { name: 'What it is', desc: 'NEXUS is a command center with several AI agents. Each has its own personality and skills. You switch between them and chat.' },
        { name: 'API key', desc: 'Agents need an Anthropic key. Add it in ⚙ Settings → API keys. It is stored encrypted on your device only.' },
        { name: 'First message', desc: 'Pick an agent on the left, type at the bottom and press ↑ (or Enter). The reply types in smoothly.' }
      ]
    },
    {
      icon: '🤖',
      title: 'Agents',
      items: [
        { name: 'Switching', desc: 'Click an agent in the left panel to open its chat. ATLAS analyzes startups via TrustMRR data, NOVA is an honest advisor.' },
        { name: 'About agents', desc: 'The “About agents” button is a quick guide to who does what. Click a card to switch to that agent.' },
        { name: 'New agent', desc: 'The “+ New agent” button creates your own: name, color or image avatar, system prompt (personality), tools.' },
        { name: 'Edit agent', desc: 'In the right panel: “Edit agent”. You can edit anyone, including ATLAS and NOVA — name, color, prompt, memory, knowledge.' },
        { name: 'Order', desc: 'Drag agents in the list to reorder them.' },
        { name: 'Hand off ⇄', desc: 'The ⇄ button in the chat header hands the current conversation to another agent — the full history is kept and the new agent continues.' }
      ]
    },
    {
      icon: '💬',
      title: 'Chats',
      items: [
        { name: 'Multiple chats', desc: 'Each agent can have many separate conversations. + in the header starts a new one. The “💬 ▾” button lists all chats.' },
        { name: 'Auto-naming', desc: 'After the first reply, a chat gets a short meaningful title automatically.' },
        { name: 'Pin 📌', desc: 'Pin important chats — they move to the top of the list.' },
        { name: 'Folders 📁', desc: 'Organize chats into folders: set a folder name and they group together.' },
        { name: 'Rename / delete', desc: 'In the chats menu: ✎ rename, 🗑 delete.' },
        { name: 'Export ⬇', desc: 'Save any chat as a Markdown (.md) file for backup or sharing.' },
        { name: 'Draft', desc: 'If you start typing but don’t send, the text is saved. Switch away and back — it’s still there.' }
      ]
    },
    {
      icon: '✍️',
      title: 'Message actions',
      items: [
        { name: 'Copy ⧉', desc: 'Copy any message with one button.' },
        { name: 'Regenerate ↻', desc: 'Re-run the agent’s answer to get a different take.' },
        { name: 'Another model ⇄', desc: 'Re-run the same question with a different model (e.g. smarter on Opus) — one-off.' },
        { name: 'Edit ✎', desc: 'Edit your own message and resend — everything after it is replaced.' },
        { name: 'Bookmark ☆', desc: 'Star an important answer. All bookmarks live in one list (Ctrl+K → Bookmarks).' },
        { name: 'Continue ⏵', desc: 'After “Stop”, finish the answer from where it left off with “Continue”.' }
      ]
    },
    {
      icon: '⌨️',
      title: 'Composer (left buttons)',
      items: [
        { name: '⚡ Templates', desc: 'Ready commands: Summarize, Translate, Pros and cons, etc. Also opens by typing “/”.' },
        { name: '📎 Attachments', desc: 'Attach an image, PDF or text file. You can also drag a file in or paste an image with Ctrl+V.' },
        { name: '🪑 Round table', desc: 'One question, every agent answers at once in side-by-side columns. Then “🪄 Synthesize” (combined answer), “↻ Another round”, or “→ Open in chat” for any answer.' },
        { name: '🤝 Call for help', desc: 'Summon another agent into the current chat — it reads the conversation and helps with its perspective.' },
        { name: '🎙 Voice', desc: 'Dictate a message by voice (if speech recognition is available on your system).' },
        { name: '@ Mention', desc: 'Type @Name in the text — the mentioned agent answers that message as a guest.' },
        { name: 'Answer format', desc: 'Above the field: Auto / Table / Article / List / Steps / Concise — controls the shape of the answer and is remembered per chat.' },
        { name: 'Model', desc: 'Above the field: Haiku (cheap/fast), Sonnet (balanced), Opus (smartest). Chosen per chat.' }
      ]
    },
    {
      icon: '🧠',
      title: 'What agents can do',
      items: [
        { name: 'Web search 🌐', desc: 'Agents can search the web for fresh info. Toggle it in ⚙ Settings (billed separately).' },
        { name: 'TrustMRR tools', desc: 'ATLAS pulls real startup revenue data: leaderboard, deep-dive, search, compare, filter by country/category.' },
        { name: 'Memory', desc: 'In the agent editor: “Memory” — facts the agent always remembers (e.g. “my product is X”).' },
        { name: 'Knowledge base', desc: 'Upload documents once — the agent references them in every chat, no need to re-attach.' },
        { name: 'Custom tools (API)', desc: 'Connect your own data source: name, URL with {query}, method. The agent calls it when needed.' },
        { name: 'Charts & diagrams', desc: 'Agents can render bar charts, math formulas and flow diagrams right in the answer.' }
      ]
    },
    {
      icon: '🔎',
      title: 'Search & organization',
      items: [
        { name: 'Search all chats', desc: 'The “Search all chats” bar in the left panel searches across every agent and chat. Click a result to jump there.' },
        { name: 'Bookmarks ★', desc: 'All starred answers in one place (Ctrl+K → Bookmarks). Click to jump to the chat.' },
        { name: 'Search within an agent', desc: 'The chats menu (💬 ▾) has a search box for the current agent’s chats.' }
      ]
    },
    {
      icon: '⚙️',
      title: 'Settings',
      items: [
        { name: 'API keys', desc: 'Anthropic key (required) and TrustMRR (for ATLAS). Stored encrypted.' },
        { name: 'Default model', desc: 'Model, temperature (creativity) and max answer length for new chats.' },
        { name: 'Theme & language', desc: 'Dark/light theme and UI language (English/Russian). Agents reply in the UI language.' },
        { name: 'Export / import', desc: 'Save everything (agents, chats, settings) to one JSON file and restore it later.' }
      ]
    },
    {
      icon: '⚡',
      title: 'Commands & shortcuts',
      items: [
        { name: 'Ctrl + K', desc: 'Command palette and quick agent switching. Inside: Bookmarks, About agents, Toggle web search, Export.' },
        { name: '“Navigate” button', desc: 'Same as Ctrl+K but as a button, if you prefer the mouse.' },
        { name: 'Ctrl + N', desc: 'New chat with the current agent.' },
        { name: 'Ctrl + 1…9', desc: 'Quickly switch agents by their position in the list.' },
        { name: 'Enter / Shift+Enter', desc: 'Enter sends the message. Shift+Enter inserts a line break.' },
        { name: 'Ctrl + V', desc: 'Paste an image from the clipboard straight into the input.' },
        { name: 'Panel sizes', desc: 'Drag the edges of the left/right panels to resize. The arrows collapse the panels.' }
      ]
    },
    {
      icon: '📊',
      title: 'Context & cost',
      items: [
        { name: 'Cost meter', desc: 'Bottom-right shows approximate spend and tokens for the current agent.' },
        { name: 'Context size', desc: 'Shows how “long” the conversation has grown. Bigger = more expensive and slower replies.' },
        { name: 'Compress 🗜', desc: 'When a chat grows large, “Compress” folds older messages into a short summary to save tokens.' },
        { name: 'Auto-retry', desc: 'If the API is briefly unavailable, the app resends automatically with a delay — nothing to click.' }
      ]
    }
  ]
}

// Keyboard shortcuts (shown in the dedicated Shortcuts modal).
export const SHORTCUTS = {
  ru: [
    { keys: 'Ctrl + N', desc: 'Новый чат' },
    { keys: 'Ctrl + 1…9', desc: 'Переключить агента по номеру' },
    { keys: '/', desc: 'Открыть шаблоны промптов (в начале строки)' }
  ],
  en: [
    { keys: 'Ctrl + N', desc: 'New chat' },
    { keys: 'Ctrl + 1…9', desc: 'Switch agent by number' },
    { keys: '/', desc: 'Open prompt templates (at line start)' }
  ]
}
