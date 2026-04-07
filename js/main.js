// ===== MAIN ENTRY POINT =====

const Game = {
    images: {},
    debugMode: false,
    lastTimestamp: 0,

    async start() {
        this._updateLoading('Загрузка ассетов...');

        // Collect all image sources
        const imageSources = {
            'assets/town-base.png': 'assets/town-base.png',
            'assets/town-walkmap.png': 'assets/town-walkmap.png',
            [CONFIG.CHARACTER.spriteSheet]: CONFIG.CHARACTER.spriteSheet,
        };
        for (const anim of CONFIG.ANIMATIONS) {
            imageSources[anim.spriteSheet] = anim.spriteSheet;
        }
        // Scroll sprite is optional — loaded separately so missing file won't block startup

        try {
            this.images = await this._loadImages(imageSources);
        } catch (e) {
            this._updateLoading('Ошибка загрузки: ' + e.message);
            return;
        }

        this._updateLoading('Инициализация...');

        Renderer.init();
        Renderer.cacheBaseImage(this.images['assets/town-base.png']);
        WalkMap.parse(this.images['assets/town-walkmap.png']);
        Animations.init(this.images);
        Character.init(this.images);
        Interactions.init();
        Scenes.init();
        Scenes.loadScrollSprite(this.images);
        // Try to load scroll sprite separately (non-blocking)
        this._loadOptionalImage(CONFIG.SCROLL_SPRITE.spriteSheet).then(img => {
            if (img) Scenes.setScrollImage(img);
        });
        this._setupEvents();

        // Hide loading, show canvas
        document.getElementById('loading').style.display = 'none';
        Renderer.canvas.style.display = 'block';

        this.lastTimestamp = performance.now();
        requestAnimationFrame((ts) => this._gameLoop(ts));
    },

    _gameLoop(timestamp) {
        const deltaTime = Math.min(timestamp - this.lastTimestamp, 50); // cap at 50ms
        this.lastTimestamp = timestamp;

        Renderer.clear();

        if (Scenes.currentScene === 'town') {
            // Town scene
            Renderer.drawBase();
            Animations.draw(Renderer.ctx, timestamp);
            FountainGlow.draw(Renderer.ctx, timestamp);
            Character.update(timestamp, deltaTime);
            Character.draw(Renderer.ctx);

            if (this.debugMode) {
                WalkMap.drawDebug(Renderer.ctx);
                Interactions.drawDebug(Renderer.ctx);
                if (Character.path) {
                    Renderer.ctx.strokeStyle = 'rgba(255, 0, 255, 0.6)';
                    Renderer.ctx.lineWidth = 2;
                    Renderer.ctx.beginPath();
                    Renderer.ctx.moveTo(Character.x, Character.y);
                    for (let i = Character.pathIndex; i < Character.path.length; i++) {
                        Renderer.ctx.lineTo(Character.path[i].x, Character.path[i].y);
                    }
                    Renderer.ctx.stroke();
                }
            }
        } else {
            // Interior scene
            Scenes.draw(Renderer.ctx);
        }

        requestAnimationFrame((ts) => this._gameLoop(ts));
    },

    _setupEvents() {
        const canvas = Renderer.canvas;

        canvas.addEventListener('click', (e) => {
            const world = Renderer.screenToWorld(e.clientX, e.clientY);
            if (!Scenes.handleClick(world.x, world.y)) {
                Character.handleClick(world.x, world.y);
            }
        });

        canvas.addEventListener('mousemove', (e) => {
            const world = Renderer.screenToWorld(e.clientX, e.clientY);
            if (!Scenes.handleMouseMove(world.x, world.y)) {
                Interactions.handleMouseMove(world.x, world.y);
            }
        });

        canvas.addEventListener('mouseleave', () => {
            document.getElementById('building-name').classList.remove('visible');
            Renderer.canvas.style.cursor = 'crosshair';
        });

        canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const world = Renderer.screenToWorld(touch.clientX, touch.clientY);
            if (!Scenes.handleClick(world.x, world.y)) {
                Character.handleClick(world.x, world.y);
            }
        }, { passive: false });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'd' || e.key === 'D') {
                this.debugMode = !this.debugMode;
            }
        });
    },

    _loadImages(sources) {
        const entries = Object.entries(sources);
        let loaded = 0;
        return new Promise((resolve, reject) => {
            const images = {};
            if (entries.length === 0) resolve(images);
            for (const [key, src] of entries) {
                const img = new Image();
                img.onload = () => {
                    images[key] = img;
                    loaded++;
                    this._updateLoading(`Загрузка ассетов... ${loaded}/${entries.length}`);
                    if (loaded === entries.length) resolve(images);
                };
                img.onerror = () => reject(new Error(`Не удалось загрузить: ${src}`));
                img.src = src;
            }
        });
    },

    _updateLoading(text) {
        const el = document.getElementById('loading-text');
        if (el) el.textContent = text;
    },

    _loadOptionalImage(src) {
        return new Promise(resolve => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = src;
        });
    },
};

document.addEventListener('DOMContentLoaded', () => Game.start());
