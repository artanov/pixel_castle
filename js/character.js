// ===== CHARACTER (Claude Mascot) =====

const Character = {
    x: 0,
    y: 0,
    state: 'IDLE', // IDLE | WALKING
    direction: 0,  // 0=front(SE), 1=back(NW), 2=left(SW), 3=right(NE)
    currentFrame: 0,
    lastFrameTime: 0,
    path: null,
    pathIndex: 0,
    targetBuilding: null, // building we're walking to
    img: null,
    frameW: 0,
    frameH: 0,

    init(images) {
        const cfg = CONFIG.CHARACTER;
        this.x = cfg.startX;
        this.y = cfg.startY;
        this.state = 'IDLE';
        this.direction = 0;
        this.currentFrame = 0;

        const rawImg = images[cfg.spriteSheet];
        if (rawImg) {
            this.img = this._cleanWhiteFringe(rawImg);
            this.frameW = Math.floor(rawImg.width / cfg.cols);
            this.frameH = Math.floor(rawImg.height / cfg.rows);
        }
    },

    navigateToBuilding(building) {
        const entranceGrid = WalkMap.worldToGrid(building.entrance.x, building.entrance.y);
        const currentGrid = WalkMap.worldToGrid(this.x, this.y);

        // If entrance isn't walkable, find nearest walkable tile
        let targetGrid = entranceGrid;
        if (!WalkMap.isWalkable(entranceGrid.x, entranceGrid.y)) {
            const nearest = WalkMap.findNearestWalkable(entranceGrid.x, entranceGrid.y);
            if (!nearest) {
                console.warn(`No walkable tile near entrance of ${building.id}`);
                return;
            }
            targetGrid = nearest;
        }

        let startGrid = currentGrid;
        if (!WalkMap.isWalkable(currentGrid.x, currentGrid.y)) {
            const nearest = WalkMap.findNearestWalkable(currentGrid.x, currentGrid.y);
            if (!nearest) return;
            startGrid = nearest;
        }

        const path = Pathfinder.findPath(startGrid.x, startGrid.y, targetGrid.x, targetGrid.y);
        if (path) {
            this.targetBuilding = building;
            this._startWalking(path);
        } else {
            console.warn(`No path found to ${building.id}`);
        }
    },

    handleClick(worldX, worldY) {
        // First check if clicking a building
        if (Interactions.handleClick(worldX, worldY)) return;

        // Otherwise walk to clicked point
        this.targetBuilding = null;
        const targetGrid = WalkMap.worldToGrid(worldX, worldY);
        const currentGrid = WalkMap.worldToGrid(this.x, this.y);

        const path = Pathfinder.findPath(currentGrid.x, currentGrid.y, targetGrid.x, targetGrid.y);
        if (path) {
            this._startWalking(path);
        }
    },

    _startWalking(gridPath) {
        if (!gridPath || gridPath.length < 2) return;
        this.path = gridPath.map(p => WalkMap.gridToWorld(p.x, p.y));
        this.pathIndex = 1;
        this.state = 'WALKING';
        Interactions.arrivedAtBuilding = null;
    },

    update(timestamp, deltaTime) {
        const cfg = CONFIG.CHARACTER;

        if (this.state === 'WALKING' && this.path) {
            const target = this.path[this.pathIndex];
            const dx = target.x - this.x;
            const dy = target.y - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const step = cfg.speed * (deltaTime / 1000);

            if (dist <= step) {
                this.x = target.x;
                this.y = target.y;
                this.pathIndex++;
                if (this.pathIndex >= this.path.length) {
                    this.state = 'IDLE';
                    this.path = null;
                    this.currentFrame = 0;
                    // Notify if arrived at building
                    if (this.targetBuilding) {
                        Interactions.onCharacterArrived(this.targetBuilding);
                        this.targetBuilding = null;
                    }
                }
            } else {
                this.x += (dx / dist) * step;
                this.y += (dy / dist) * step;
            }

            // Determine direction by looking ahead several waypoints to avoid flickering
            this.direction = this._getSmoothDirection();

            // Animate walk cycle
            if (timestamp - this.lastFrameTime >= cfg.frameDuration) {
                this.currentFrame = (this.currentFrame + 1) % cfg.cols;
                this.lastFrameTime = timestamp;
            }
        }
    },

    draw(ctx) {
        if (!this.img) return;
        const cfg = CONFIG.CHARACTER;

        const srcX = this.currentFrame * this.frameW;
        const srcY = this.direction * this.frameH;

        ctx.drawImage(
            this.img,
            srcX, srcY, this.frameW, this.frameH,
            this.x - cfg.drawWidth / 2,
            this.y - cfg.drawHeight,
            cfg.drawWidth,
            cfg.drawHeight
        );
    },

    _getSmoothDirection() {
        if (!this.path) return this.direction;
        // Look ahead ~5 waypoints to get the overall movement direction
        const lookAhead = Math.min(this.pathIndex + 5, this.path.length - 1);
        const target = this.path[lookAhead];
        const dx = target.x - this.x;
        const dy = target.y - this.y;
        // Need some minimum distance to change direction
        if (Math.abs(dx) < 3 && Math.abs(dy) < 3) return this.direction;
        return this._angleToDirection(dx, dy);
    },

    _angleToDirection(dx, dy) {
        const angle = Math.atan2(dy, dx);
        const deg = angle * 180 / Math.PI;
        if (deg >= -45 && deg < 45) return 3;   // right (NE)
        if (deg >= 45 && deg < 135) return 0;    // front (SE/down)
        if (deg >= -135 && deg < -45) return 1;  // back (NW/up)
        return 2;                                 // left (SW)
    },

    _cleanWhiteFringe(img) {
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const cctx = c.getContext('2d');
        cctx.drawImage(img, 0, 0);
        const imageData = cctx.getImageData(0, 0, c.width, c.height);
        const d = imageData.data;
        for (let i = 0; i < d.length; i += 4) {
            // Remove white background fringe
            if (d[i] > 230 && d[i + 1] > 230 && d[i + 2] > 230) {
                d[i + 3] = 0;
            } else if (d[i] > 200 && d[i + 1] > 200 && d[i + 2] > 200) {
                d[i + 3] = Math.floor(d[i + 3] * 0.3);
            }
            // Remove pure black background remnants (rgb all < 5)
            if (d[i] < 5 && d[i + 1] < 5 && d[i + 2] < 5) {
                d[i + 3] = 0;
            }
        }
        cctx.putImageData(imageData, 0, 0);
        return c;
    },

};
