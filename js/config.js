// ===== GAME CONFIGURATION =====

const CONFIG = {
    // Base image dimensions (art-space)
    BASE_WIDTH: 1376,
    BASE_HEIGHT: 768,

    // Walkmap tile size for pathfinding grid
    TILE_SIZE: 8,

    // Character settings
    CHARACTER: {
        spriteSheet: 'assets/sprites/claude-walk.png',
        cols: 8,        // frames per direction
        rows: 4,        // directions: 0=front(SE), 1=back(NW), 2=left(SW), 3=right(NE)
        drawWidth: 40,  // size on canvas
        drawHeight: 48,
        speed: 200,     // pixels per second in art-space
        frameDuration: 120, // ms per animation frame
        // Starting position (art-space) - center of town square
        startX: 612,
        startY: 444,
    },

    // Sprite animations overlaid on the base image
    ANIMATIONS: [
        // Torches - positions from torch-map.png
        { id: 'torch-1', spriteSheet: 'assets/sprites/torch.png', cols: 4, rows: 1, drawWidth: 18, drawHeight: 24, frameDuration: 150, x: 1016, y: 113, loop: true, removeWhiteBg: true },
        { id: 'torch-2', spriteSheet: 'assets/sprites/torch.png', cols: 4, rows: 1, drawWidth: 18, drawHeight: 24, frameDuration: 160, x: 1264, y: 169, loop: true, removeWhiteBg: true },
        { id: 'torch-3', spriteSheet: 'assets/sprites/torch.png', cols: 4, rows: 1, drawWidth: 18, drawHeight: 24, frameDuration: 140, x: 423, y: 180, loop: true, removeWhiteBg: true },
        { id: 'torch-4', spriteSheet: 'assets/sprites/torch.png', cols: 4, rows: 1, drawWidth: 18, drawHeight: 24, frameDuration: 170, x: 1303, y: 187, loop: true, removeWhiteBg: true },
        { id: 'torch-5', spriteSheet: 'assets/sprites/torch.png', cols: 4, rows: 1, drawWidth: 18, drawHeight: 24, frameDuration: 145, x: 359, y: 210, loop: true, removeWhiteBg: true },
        { id: 'torch-6', spriteSheet: 'assets/sprites/torch.png', cols: 4, rows: 1, drawWidth: 18, drawHeight: 24, frameDuration: 155, x: 837, y: 287, loop: true, removeWhiteBg: true },
        { id: 'torch-7', spriteSheet: 'assets/sprites/torch.png', cols: 4, rows: 1, drawWidth: 18, drawHeight: 24, frameDuration: 165, x: 196, y: 658, loop: true, removeWhiteBg: true },
        { id: 'torch-8', spriteSheet: 'assets/sprites/torch.png', cols: 4, rows: 1, drawWidth: 18, drawHeight: 24, frameDuration: 135, x: 124, y: 692, loop: true, removeWhiteBg: true },
    ],

    // Fountain glow effect (programmatic, no sprite)
    FOUNTAIN: {
        x: 660,
        y: 370,
        baseRadius: 50,
        pulseAmount: 15,
        pulseSpeed: 0.002,
        color: { r: 80, g: 180, b: 255 },
        opacity: 0.25,
    },

    // Buildings - clickable zones with entrance points (world coords near red dots on walkmap)
    BUILDINGS: [
        {
            id: 'castle',
            name: 'Замок Эльдория',
            desc: 'Величественный каменный замок на холме',
            hitBox: { x: 50, y: 10, w: 300, h: 220 },
            entrance: { x: 396, y: 220 }, // exact green tile on road to castle
            page: 'castle',
        },
        {
            id: 'tavern',
            name: 'Таверна "Ржавый Кубок"',
            desc: 'Уютная таверна с тёплым очагом',
            hitBox: { x: 820, y: 140, w: 240, h: 190 },
            entrance: { x: 868, y: 308 }, // exact green tile
            page: 'tavern',
        },
        {
            id: 'market',
            name: 'Рыночная площадь',
            desc: 'Лотки с товарами из далёких земель',
            hitBox: { x: 280, y: 400, w: 170, h: 120 },
            entrance: { x: 492, y: 588 }, // exact green tile
            page: 'market',
        },
        {
            id: 'house-left',
            name: 'Дом кузнеца',
            desc: 'Старый дом у южной дороги',
            hitBox: { x: 10, y: 580, w: 160, h: 150 },
            entrance: { x: 172, y: 716 }, // exact green tile
            page: 'house-left',
        },
        {
            id: 'house-right',
            name: 'Дом алхимика',
            desc: 'Здесь варят зелья и снадобья',
            hitBox: { x: 1200, y: 580, w: 170, h: 150 },
            entrance: { x: 1252, y: 740 }, // exact green tile on road
            page: 'house-right',
        },
        {
            id: 'fountain',
            name: 'Волшебный фонтан',
            desc: 'Фонтан с магической светящейся водой',
            hitBox: { x: 610, y: 370, w: 150, h: 110 },
            entrance: { x: 628, y: 428 }, // exact green tile
            page: 'fountain',
        },
    ],

    // Scroll sprite for interior items
    SCROLL_SPRITE: {
        spriteSheet: 'assets/sprites/scroll.png',
        drawWidth: 80,
        drawHeight: 100,
    },

    // Interior scenes for each building
    INTERIORS: {
        castle: {
            background: 'assets/interiors/castle.png',
            items: [
                { id: 'skills', label: 'SKILLS', x: 200, y: 350, content: {
                    title: 'SKILLS',
                    subtitle: 'Custom Slash Commands',
                    sections: [
                        { heading: 'Что такое Skills?', text: 'Skills — это пользовательские команды (slash commands), расширяющие возможности Claude Code. Это markdown-файлы с инструкциями, которые Claude выполняет при вызове через / префикс.' },
                        { heading: 'Где хранятся', text: 'User-level: ~/.claude/skills/<name>/SKILL.md — доступны во всех проектах.\nProject-level: .claude/skills/<name>/SKILL.md — только в текущем проекте.\nВложенные директории автоматически обнаруживаются (удобно для монорепозиториев).' },
                        { heading: 'Как создать', text: '1. Создайте папку: .claude/skills/my-skill/\n2. Создайте SKILL.md с YAML frontmatter и инструкциями\n3. Опционально: добавьте шаблоны, примеры, скрипты' },
                        { heading: '$ARGUMENTS', text: 'Используйте $ARGUMENTS для захвата аргументов после имени команды.\n$ARGUMENTS — все аргументы строкой\n$ARGUMENTS[0], $0 — первый аргумент\n$ARGUMENTS[1], $1 — второй аргумент' },
                        { heading: 'Frontmatter поля', text: 'name — имя slash-команды\ndescription — когда использовать (до 250 символов)\nallowed-tools — инструменты без подтверждения\ncontext: fork — запуск в изолированном субагенте\npaths — glob-паттерны для автоактивации' },
                        { heading: 'Примеры', text: 'Deploy — пошаговый деплой\nAPI conventions — справочный контент\nPR summarizer — использует gh pr diff\nSafe reader — режим только для чтения' },
                    ]
                }},
                { id: 'mcp', label: 'MCP', x: 450, y: 350 },
                { id: 'claude-md', label: 'CLAUDE.MD', x: 700, y: 350 },
                { id: 'memory', label: 'MEMORY', x: 950, y: 350 },
                { id: 'subagents', label: 'SUBAGENTS', x: 1200, y: 350 },
            ],
        },
        tavern: { background: 'assets/interiors/tavern.png', items: [] },
        market: { background: 'assets/interiors/market.png', items: [] },
        'house-left': { background: 'assets/interiors/house-left.png', items: [] },
        'house-right': { background: 'assets/interiors/house-right.png', items: [] },
        fountain: { background: 'assets/interiors/fountain.png', items: [] },
    },

    // Walkmap color thresholds
    WALKMAP_COLORS: {
        THRESHOLD: 100,
    },
};
