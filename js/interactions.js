// ===== BUILDING INTERACTIONS =====

const Interactions = {
    tooltip: null,
    nameLabel: null,
    activeBuilding: null,
    arrivedAtBuilding: null, // building the character has reached

    init() {
        this.tooltip = document.getElementById('tooltip');
        this.nameLabel = document.getElementById('building-name');
    },

    // Find which building the world point is inside
    _hitTest(worldX, worldY) {
        for (const b of CONFIG.BUILDINGS) {
            const h = b.hitBox;
            if (worldX >= h.x && worldX <= h.x + h.w &&
                worldY >= h.y && worldY <= h.y + h.h) {
                return b;
            }
        }
        return null;
    },

    handleClick(worldX, worldY) {
        const building = this._hitTest(worldX, worldY);
        if (!building) return false; // not a building click

        // If character already arrived at this building and user clicks again
        if (this.arrivedAtBuilding === building && building.page) {
            Scenes.enter(building.page);
            return true;
        }

        // Navigate character to building entrance
        this.arrivedAtBuilding = null;
        Character.navigateToBuilding(building);
        return true; // consumed the click
    },

    // Called by Character when it arrives at a building entrance
    onCharacterArrived(building) {
        this.arrivedAtBuilding = building;
        // Show arrival tooltip
        this._showTooltip(building, building.entrance.x, building.entrance.y);
        // Auto-hide after 3 seconds
        setTimeout(() => {
            if (this.arrivedAtBuilding === building) {
                this.tooltip.classList.remove('visible');
            }
        }, 3000);
    },

    handleMouseMove(worldX, worldY) {
        const building = this._hitTest(worldX, worldY);

        if (building) {
            // Show building name label
            this.nameLabel.textContent = building.name;
            this.nameLabel.classList.add('visible');

            // Position label
            const rect = Renderer.canvas.getBoundingClientRect();
            const centerX = (building.hitBox.x + building.hitBox.w / 2) * Renderer.scale + rect.left;
            const topY = building.hitBox.y * Renderer.scale + rect.top;
            this.nameLabel.style.left = centerX + 'px';
            this.nameLabel.style.top = (topY - 10) + 'px';

            // Change cursor
            Renderer.canvas.style.cursor = 'pointer';
        } else {
            this.nameLabel.classList.remove('visible');
            Renderer.canvas.style.cursor = 'crosshair';
        }
    },

    _showTooltip(building, wx, wy) {
        const line2 = building.page ? '<br><span class="hint">Нажмите ещё раз чтобы войти</span>' : '';
        this.tooltip.innerHTML = `<strong>${building.name}</strong><br>${building.desc}${line2}`;
        this.tooltip.classList.add('visible');

        const rect = Renderer.canvas.getBoundingClientRect();
        const screenX = wx * Renderer.scale + rect.left;
        const screenY = wy * Renderer.scale + rect.top;
        this.tooltip.style.left = (screenX + 15) + 'px';
        this.tooltip.style.top = (screenY - 40) + 'px';
    },

    // Debug: draw building zones and entrances
    drawDebug(ctx) {
        ctx.lineWidth = 2;
        for (const b of CONFIG.BUILDINGS) {
            const h = b.hitBox;
            // Zone outline
            ctx.strokeStyle = 'rgba(255, 255, 0, 0.5)';
            ctx.strokeRect(h.x, h.y, h.w, h.h);
            // Zone name
            ctx.fillStyle = 'rgba(255, 255, 0, 0.8)';
            ctx.font = '10px monospace';
            ctx.fillText(b.name, h.x + 4, h.y + 14);
            // Entrance point
            ctx.fillStyle = 'rgba(255, 0, 0, 0.8)';
            ctx.beginPath();
            ctx.arc(b.entrance.x, b.entrance.y, 5, 0, Math.PI * 2);
            ctx.fill();
        }
    },
};
