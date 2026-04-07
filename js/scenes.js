// ===== SCENE MANAGER =====

const Scenes = {
    currentScene: 'town',
    interiorImg: null,
    scrollImg: null,
    hoveredItem: null,
    fadeOverlay: null,
    backBtn: null,
    _currentInterior: null,

    init() {
        this.fadeOverlay = document.getElementById('fade-overlay');
        this.backBtn = document.getElementById('back-btn');
        this.backBtn.addEventListener('click', () => this.exit());
    },

    // Load scroll sprite once at game start
    loadScrollSprite(images) {
        const src = CONFIG.SCROLL_SPRITE.spriteSheet;
        if (images[src]) {
            this.scrollImg = this._removeWhiteBg(images[src]);
        }
    },

    setScrollImage(img) {
        if (img) this.scrollImg = this._removeWhiteBg(img);
    },

    _removeWhiteBg(img) {
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const cctx = c.getContext('2d');
        cctx.drawImage(img, 0, 0);
        const imageData = cctx.getImageData(0, 0, c.width, c.height);
        const d = imageData.data;
        for (let i = 0; i < d.length; i += 4) {
            const r = d[i], g = d[i + 1], b = d[i + 2];
            // Remove white pixels
            if (r > 230 && g > 230 && b > 230) {
                d[i + 3] = 0;
            }
            // Remove checkerboard pattern (light gray ~204 and white alternating)
            else if (r > 190 && g > 190 && b > 190 && Math.abs(r - g) < 10 && Math.abs(g - b) < 10) {
                d[i + 3] = 0;
            }
        }
        cctx.putImageData(imageData, 0, 0);
        return c;
    },

    async enter(buildingId) {
        const interior = CONFIG.INTERIORS[buildingId];
        if (!interior) return;

        this._currentInterior = interior;

        // Fade out
        this.fadeOverlay.classList.add('active');
        await this._wait(500);

        // Load background image
        try {
            this.interiorImg = await this._loadImage(interior.background);
        } catch (e) {
            // If no background image yet, use a dark placeholder
            this.interiorImg = null;
        }

        this.currentScene = buildingId;
        this.hoveredItem = null;

        // Show back button, hide town UI
        this.backBtn.classList.add('visible');
        document.getElementById('building-name').classList.remove('visible');
        document.getElementById('tooltip').classList.remove('visible');

        // Fade in
        await this._wait(100);
        this.fadeOverlay.classList.remove('active');
    },

    async exit() {
        // Fade out
        this.fadeOverlay.classList.add('active');
        await this._wait(500);

        this.currentScene = 'town';
        this.interiorImg = null;
        this._currentInterior = null;
        this.hoveredItem = null;

        // Hide back button
        this.backBtn.classList.remove('visible');

        // Fade in
        await this._wait(100);
        this.fadeOverlay.classList.remove('active');
    },

    draw(ctx) {
        if (this.currentScene === 'town') return;

        const w = CONFIG.BASE_WIDTH;
        const h = CONFIG.BASE_HEIGHT;

        // Draw background or dark placeholder
        if (this.interiorImg) {
            ctx.drawImage(this.interiorImg, 0, 0, w, h);
        } else {
            ctx.fillStyle = '#0a0a18';
            ctx.fillRect(0, 0, w, h);
            // Show building name as placeholder text
            ctx.fillStyle = '#4444aa';
            ctx.font = '16px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('Interior: ' + this.currentScene, w / 2, h / 2 - 40);
            ctx.font = '10px "Press Start 2P", monospace';
            ctx.fillStyle = '#333366';
            ctx.fillText('(background image not found)', w / 2, h / 2 + 10);
            ctx.textAlign = 'left';
        }

        // Draw scroll items
        if (!this._currentInterior) return;
        const items = this._currentInterior.items;
        const scrollCfg = CONFIG.SCROLL_SPRITE;

        for (const item of items) {
            const dx = item.x - scrollCfg.drawWidth / 2;
            const dy = item.y - scrollCfg.drawHeight / 2;
            const isHovered = this.hoveredItem === item;

            // Draw scroll sprite or fallback rectangle
            if (this.scrollImg) {
                if (isHovered) {
                    ctx.save();
                    ctx.shadowColor = 'rgba(150, 150, 255, 0.8)';
                    ctx.shadowBlur = 20;
                }
                ctx.drawImage(this.scrollImg, dx, dy, scrollCfg.drawWidth, scrollCfg.drawHeight);
                if (isHovered) {
                    ctx.restore();
                }
            } else {
                // Fallback: draw a scroll-like rectangle
                ctx.fillStyle = isHovered ? '#3a2a15' : '#2a1a0a';
                ctx.fillRect(dx, dy, scrollCfg.drawWidth, scrollCfg.drawHeight);
                ctx.strokeStyle = isHovered ? '#aa8844' : '#664422';
                ctx.lineWidth = 2;
                ctx.strokeRect(dx, dy, scrollCfg.drawWidth, scrollCfg.drawHeight);
            }

            // Draw label text below scroll
            ctx.fillStyle = isHovered ? '#ffffff' : '#ccccdd';
            ctx.font = '8px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(item.label, item.x, item.y + scrollCfg.drawHeight / 2 + 16);
            ctx.textAlign = 'left';
        }
    },

    handleClick(worldX, worldY) {
        if (this.currentScene === 'town') return false;
        if (!this._currentInterior) return true;

        const item = this._hitTestItem(worldX, worldY);
        if (item) {
            this._onItemClick(item);
        }
        return true; // consumed the click (we're in interior)
    },

    handleMouseMove(worldX, worldY) {
        if (this.currentScene === 'town') return false;
        if (!this._currentInterior) return true;

        const item = this._hitTestItem(worldX, worldY);
        this.hoveredItem = item;
        Renderer.canvas.style.cursor = item ? 'pointer' : 'default';
        return true;
    },

    _hitTestItem(worldX, worldY) {
        if (!this._currentInterior) return null;
        const scrollCfg = CONFIG.SCROLL_SPRITE;

        for (const item of this._currentInterior.items) {
            const dx = item.x - scrollCfg.drawWidth / 2;
            const dy = item.y - scrollCfg.drawHeight / 2;
            if (worldX >= dx && worldX <= dx + scrollCfg.drawWidth &&
                worldY >= dy && worldY <= dy + scrollCfg.drawHeight + 20) {
                return item;
            }
        }
        return null;
    },

    _onItemClick(item) {
        if (!item.content) {
            // No content yet — show tooltip
            const tooltip = document.getElementById('tooltip');
            tooltip.innerHTML = `<strong>${item.label}</strong><br>Coming soon...`;
            tooltip.classList.add('visible');
            tooltip.style.left = '50%';
            tooltip.style.top = '80%';
            tooltip.style.transform = 'translateX(-50%)';
            setTimeout(() => {
                tooltip.classList.remove('visible');
                tooltip.style.transform = '';
            }, 2000);
            return;
        }

        // Build scroll content HTML
        const c = item.content;
        let html = `<h2>${c.title}</h2>`;
        if (c.subtitle) html += `<div class="scroll-subtitle">${c.subtitle}</div>`;
        for (const section of c.sections) {
            html += `<div class="scroll-section"><h3>${section.heading}</h3><p>${section.text}</p></div>`;
        }

        const contentEl = document.getElementById('scroll-content');
        contentEl.innerHTML = html;

        const overlay = document.getElementById('scroll-overlay');
        overlay.classList.add('visible');

        // Close handler
        const closeBtn = document.getElementById('scroll-close');
        const closeHandler = () => {
            overlay.classList.remove('visible');
            closeBtn.removeEventListener('click', closeHandler);
            overlay.removeEventListener('click', bgClickHandler);
        };
        const bgClickHandler = (e) => {
            if (e.target === overlay) closeHandler();
        };
        closeBtn.addEventListener('click', closeHandler);
        overlay.addEventListener('click', bgClickHandler);
    },

    _loadImage(src) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error('Failed to load: ' + src));
            img.src = src;
        });
    },

    _wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    },
};
