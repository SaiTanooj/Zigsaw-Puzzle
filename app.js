class JigsawPuzzle {
    constructor() {
        this.currentImage = null;
        this.pieces = [];
        this.difficulty = 0;
        this.canvas = null;
        this.ctx = null;
        this.startTime = null;
        this.timerInterval = null;
        this.gridCols = 0;
        this.gridRows = 0;
        this.pieceWidth = 0;
        this.pieceHeight = 0;
        this.puzzleOffsetX = 0;
        this.puzzleOffsetY = 0;
        this.puzzleWidth = 0;
        this.puzzleHeight = 0;
        this.draggedPiece = null;
        this.isDragging = false;
        this.dragOffset = { x: 0, y: 0 };
        
        this.init();
    }

    init() {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.setupAfterDOM());
        } else {
            this.setupAfterDOM();
        }
    }

    setupAfterDOM() {
        this.canvas = document.getElementById('puzzleCanvas');
        if (!this.canvas) {
            console.error('Canvas element not found');
            return;
        }
        
        this.ctx = this.canvas.getContext('2d');
        // Set canvas size to fit the container
        this.canvas.width = 600;
        this.canvas.height = 450;
        
        this.setupEventListeners();
        this.drawEmptyCanvas();
    }

    drawEmptyCanvas() {
        this.ctx.fillStyle = '#f0f0f0';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.fillStyle = '#666';
        this.ctx.font = '20px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('Upload an image to start!', this.canvas.width / 2, this.canvas.height / 2);
    }

    setupEventListeners() {
        // File upload
        const imageInput = document.getElementById('imageInput');
        const uploadArea = document.getElementById('uploadArea');

        if (imageInput) {
            imageInput.addEventListener('change', (e) => this.handleImageUpload(e));
        }
        
        if (uploadArea) {
            uploadArea.addEventListener('click', (e) => {
                if (e.target !== imageInput) {
                    imageInput.click();
                }
            });
            
            uploadArea.addEventListener('dragover', (e) => {
                e.preventDefault();
                uploadArea.classList.add('dragover');
            });
            
            uploadArea.addEventListener('dragleave', (e) => {
                if (!uploadArea.contains(e.relatedTarget)) {
                    uploadArea.classList.remove('dragover');
                }
            });
            
            uploadArea.addEventListener('drop', (e) => {
                e.preventDefault();
                uploadArea.classList.remove('dragover');
                const files = e.dataTransfer.files;
                if (files.length > 0 && files[0].type.startsWith('image/')) {
                    this.loadImage(files[0]);
                }
            });
        }

        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.selectDifficulty(e));
        });

        const resetBtn = document.getElementById('resetBtn');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => this.reset());
        }
        
        const playAgainBtn = document.getElementById('playAgainBtn');
        if (playAgainBtn) {
            playAgainBtn.addEventListener('click', () => this.playAgain());
        }

        // Canvas events
        this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => this.onMouseUp(e));
        this.canvas.addEventListener('mouseleave', (e) => this.onMouseUp(e));

        // Touch events
        this.canvas.addEventListener('touchstart', (e) => this.onTouchStart(e), { passive: false });
        this.canvas.addEventListener('touchmove', (e) => this.onTouchMove(e), { passive: false });
        this.canvas.addEventListener('touchend', (e) => this.onTouchEnd(e), { passive: false });
    }

    handleImageUpload(event) {
        const file = event.target.files[0];
        if (file && file.type.startsWith('image/')) {
            this.loadImage(file);
        }
    }

    loadImage(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                console.log('Image loaded successfully');
                
                // FIXED: Resize image if it's too large
                this.currentImage = this.resizeImage(img);
                this.showDifficultySelection();
                this.showPreview();
            };
            img.onerror = () => {
                console.error('Failed to load image');
                alert('Failed to load image. Please try a different image.');
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    // FIXED: Add image resizing function
    resizeImage(img) {
        const maxWidth = 800;
        const maxHeight = 600;
        
        if (img.width <= maxWidth && img.height <= maxHeight) {
            return img;
        }
        
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        const ratio = Math.min(maxWidth / img.width, maxHeight / img.height);
        canvas.width = img.width * ratio;
        canvas.height = img.height * ratio;
        
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        const resizedImg = new Image();
        resizedImg.src = canvas.toDataURL();
        return resizedImg;
    }

    showPreview() {
        const previewImage = document.getElementById('previewImage');
        if (previewImage && this.currentImage) {
            previewImage.src = this.currentImage.src;
        }
    }

    showDifficultySelection() {
        const difficultySection = document.getElementById('difficultySection');
        if (difficultySection) {
            difficultySection.style.display = 'block';
        }
    }

    selectDifficulty(event) {
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.classList.remove('selected');
        });
        
        event.target.classList.add('selected');
        
        this.difficulty = parseInt(event.target.dataset.pieces);
        console.log('Difficulty selected:', this.difficulty);
        
        setTimeout(() => {
            this.startGame();
        }, 100);
    }

    startGame() {
        console.log('Starting game with difficulty:', this.difficulty);
        
        const uploadSection = document.getElementById('uploadSection');
        const gameSection = document.getElementById('gameSection');
        
        if (uploadSection) uploadSection.style.display = 'none';
        if (gameSection) gameSection.style.display = 'block';
        
        this.generatePuzzle();
        this.startTimer();
        this.updateRemainingPieces();
    }

    generatePuzzle() {
        console.log('Generating puzzle...');
        this.pieces = [];
        
        this.calculateGridDimensions();
        console.log('Grid:', this.gridRows, 'x', this.gridCols);
        
        // Calculate puzzle area
        const imgAspectRatio = this.currentImage.width / this.currentImage.height;
        const canvasAspectRatio = this.canvas.width / this.canvas.height;
        
        if (imgAspectRatio > canvasAspectRatio) {
            this.puzzleWidth = this.canvas.width * 0.9;
            this.puzzleHeight = this.puzzleWidth / imgAspectRatio;
        } else {
            this.puzzleHeight = this.canvas.height * 0.9;
            this.puzzleWidth = this.puzzleHeight * imgAspectRatio;
        }
        
        this.puzzleOffsetX = (this.canvas.width - this.puzzleWidth) / 2;
        this.puzzleOffsetY = (this.canvas.height - this.puzzleHeight) / 2;
        
        this.pieceWidth = this.puzzleWidth / this.gridCols;
        this.pieceHeight = this.puzzleHeight / this.gridRows;
        
        // Create puzzle pieces
        for (let row = 0; row < this.gridRows; row++) {
            for (let col = 0; col < this.gridCols; col++) {
                const correctX = this.puzzleOffsetX + col * this.pieceWidth;
                const correctY = this.puzzleOffsetY + row * this.pieceHeight;
                
                let currentX, currentY;
                do {
                    currentX = Math.random() * (this.canvas.width - this.pieceWidth);
                    currentY = Math.random() * (this.canvas.height - this.pieceHeight);
                } while (
                    currentX > this.puzzleOffsetX - 100 && 
                    currentX < this.puzzleOffsetX + this.puzzleWidth + 100 &&
                    currentY > this.puzzleOffsetY - 100 && 
                    currentY < this.puzzleOffsetY + this.puzzleHeight + 100
                );
                
                const piece = {
                    id: row * this.gridCols + col,
                    row: row,
                    col: col,
                    correctX: correctX,
                    correctY: correctY,
                    currentX: currentX,
                    currentY: currentY,
                    sourceX: (col * this.currentImage.width) / this.gridCols,
                    sourceY: (row * this.currentImage.height) / this.gridRows,
                    sourceWidth: this.currentImage.width / this.gridCols,
                    sourceHeight: this.currentImage.height / this.gridRows,
                    width: this.pieceWidth,
                    height: this.pieceHeight,
                    isPlaced: false,
                    isDragging: false
                };
                this.pieces.push(piece);
            }
        }
        
        console.log('Created', this.pieces.length, 'pieces');
        this.drawPuzzle();
    }

    calculateGridDimensions() {
        const configs = {
            5: [1, 5],
            20: [4, 5],
            40: [5, 8],
            80: [8, 10],
            100: [10, 10]
        };
        
        const [rows, cols] = configs[this.difficulty] || [2, 3];
        this.gridRows = rows;
        this.gridCols = cols;
    }

    drawPuzzle() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Background
        this.ctx.fillStyle = '#f8f8f8';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Puzzle area outline
        this.ctx.strokeStyle = '#ddd';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(this.puzzleOffsetX, this.puzzleOffsetY, this.puzzleWidth, this.puzzleHeight);
        
        this.drawGrid();
        
        const sortedPieces = [...this.pieces].sort((a, b) => {
            if (a.isDragging) return 1;
            if (b.isDragging) return -1;
            if (a.isPlaced && !b.isPlaced) return -1;
            if (!a.isPlaced && b.isPlaced) return 1;
            return 0;
        });
        
        sortedPieces.forEach(piece => {
            this.drawPiece(piece);
        });
    }

    drawGrid() {
        this.ctx.strokeStyle = '#ccc';
        this.ctx.lineWidth = 1;
        this.ctx.setLineDash([3, 3]);
        
        for (let i = 1; i < this.gridCols; i++) {
            const x = this.puzzleOffsetX + i * this.pieceWidth;
            this.ctx.beginPath();
            this.ctx.moveTo(x, this.puzzleOffsetY);
            this.ctx.lineTo(x, this.puzzleOffsetY + this.puzzleHeight);
            this.ctx.stroke();
        }
        
        for (let i = 1; i < this.gridRows; i++) {
            const y = this.puzzleOffsetY + i * this.pieceHeight;
            this.ctx.beginPath();
            this.ctx.moveTo(this.puzzleOffsetX, y);
            this.ctx.lineTo(this.puzzleOffsetX + this.puzzleWidth, y);
            this.ctx.stroke();
        }
        
        this.ctx.setLineDash([]);
    }

    drawPiece(piece) {
        this.ctx.save();
        
        if (piece.isDragging) {
            this.ctx.globalAlpha = 0.8;
            this.ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
            this.ctx.shadowBlur = 10;
            this.ctx.shadowOffsetX = 5;
            this.ctx.shadowOffsetY = 5;
        } else {
            this.ctx.globalAlpha = 1;
        }
        
        try {
            this.ctx.drawImage(
                this.currentImage,
                piece.sourceX, piece.sourceY, piece.sourceWidth, piece.sourceHeight,
                piece.currentX, piece.currentY, piece.width, piece.height
            );
        } catch (error) {
            console.error('Error drawing piece:', error);
            this.ctx.fillStyle = `hsl(${piece.id * 30}, 50%, 70%)`;
            this.ctx.fillRect(piece.currentX, piece.currentY, piece.width, piece.height);
        }
        
        this.ctx.strokeStyle = piece.isPlaced ? '#2ecc71' : '#333';
        this.ctx.lineWidth = piece.isPlaced ? 3 : 2;
        this.ctx.strokeRect(piece.currentX, piece.currentY, piece.width, piece.height);
        
        this.ctx.restore();
    }

    getMousePos(event) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        
        return {
            x: (event.clientX - rect.left) * scaleX,
            y: (event.clientY - rect.top) * scaleY
        };
    }

    getPieceAt(x, y) {
        for (let i = this.pieces.length - 1; i >= 0; i--) {
            const piece = this.pieces[i];
            if (x >= piece.currentX && x <= piece.currentX + piece.width &&
                y >= piece.currentY && y <= piece.currentY + piece.height) {
                return piece;
            }
        }
        return null;
    }

    onMouseDown(event) {
        const mousePos = this.getMousePos(event);
        this.draggedPiece = this.getPieceAt(mousePos.x, mousePos.y);
        
        if (this.draggedPiece && !this.draggedPiece.isPlaced) {
            this.isDragging = true;
            this.draggedPiece.isDragging = true;
            this.dragOffset.x = mousePos.x - this.draggedPiece.currentX;
            this.dragOffset.y = mousePos.y - this.draggedPiece.currentY;
            this.canvas.style.cursor = 'grabbing';
        }
    }

    onMouseMove(event) {
        if (this.isDragging && this.draggedPiece) {
            const mousePos = this.getMousePos(event);
            
            this.draggedPiece.currentX = mousePos.x - this.dragOffset.x;
            this.draggedPiece.currentY = mousePos.y - this.dragOffset.y;
            
            this.draggedPiece.currentX = Math.max(0, Math.min(this.canvas.width - this.draggedPiece.width, this.draggedPiece.currentX));
            this.draggedPiece.currentY = Math.max(0, Math.min(this.canvas.height - this.draggedPiece.height, this.draggedPiece.currentY));
            
            this.drawPuzzle();
        }
    }

    onMouseUp(event) {
        if (this.isDragging && this.draggedPiece) {
            this.checkPiecePlacement(this.draggedPiece);
            this.draggedPiece.isDragging = false;
            this.draggedPiece = null;
            this.isDragging = false;
            this.canvas.style.cursor = 'default';
            this.drawPuzzle();
        }
    }

    onTouchStart(event) {
        event.preventDefault();
        if (event.touches.length === 1) {
            const touch = event.touches[0];
            this.onMouseDown(touch);
        }
    }

    onTouchMove(event) {
        event.preventDefault();
        if (event.touches.length === 1) {
            const touch = event.touches[0];
            this.onMouseMove(touch);
        }
    }

    onTouchEnd(event) {
        event.preventDefault();
        this.onMouseUp(event);
    }

    checkPiecePlacement(piece) {
        const snapDistance = 50;
        const deltaX = Math.abs(piece.currentX - piece.correctX);
        const deltaY = Math.abs(piece.currentY - piece.correctY);
        
        if (deltaX < snapDistance && deltaY < snapDistance) {
            piece.currentX = piece.correctX;
            piece.currentY = piece.correctY;
            piece.isPlaced = true;
            
            console.log(`Piece ${piece.id} placed correctly!`);
            
            this.updateRemainingPieces();
            this.checkCompletion();
        }
    }

    updateRemainingPieces() {
        const remaining = this.pieces.filter(p => !p.isPlaced).length;
        const remainingElement = document.getElementById('remainingPieces');
        if (remainingElement) {
            remainingElement.textContent = remaining;
        }
    }

    checkCompletion() {
        const allPlaced = this.pieces.every(p => p.isPlaced);
        
        if (allPlaced) {
            console.log('Puzzle completed!');
            this.stopTimer();
            // FIXED: Show modal immediately
            this.showSuccessModal();
        }
    }

    startTimer() {
        this.startTime = Date.now();
        this.timerInterval = setInterval(() => {
            const elapsed = Date.now() - this.startTime;
            const minutes = Math.floor(elapsed / 60000);
            const seconds = Math.floor((elapsed % 60000) / 1000);
            const timeString = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            
            const timerElement = document.getElementById('timer');
            if (timerElement) {
                timerElement.textContent = timeString;
            }
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    // FIXED: Improved success modal
    showSuccessModal() {
        const elapsed = Date.now() - this.startTime;
        const minutes = Math.floor(elapsed / 60000);
        const seconds = Math.floor((elapsed % 60000) / 1000);
        const timeString = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        const finalTimeElement = document.getElementById('finalTime');
        const successModal = document.getElementById('successModal');
        
        if (finalTimeElement) finalTimeElement.textContent = timeString;
        if (successModal) {
            successModal.style.display = 'flex';
            console.log('Success modal displayed');
        }
    }

    reset() {
        this.stopTimer();
        
        const uploadSection = document.getElementById('uploadSection');
        const gameSection = document.getElementById('gameSection');
        const difficultySection = document.getElementById('difficultySection');
        const successModal = document.getElementById('successModal');
        
        if (uploadSection) uploadSection.style.display = 'block';
        if (gameSection) gameSection.style.display = 'none';
        if (difficultySection) difficultySection.style.display = 'none';
        if (successModal) successModal.style.display = 'none';
        
        const imageInput = document.getElementById('imageInput');
        if (imageInput) imageInput.value = '';
        
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.classList.remove('selected');
        });
        
        this.currentImage = null;
        this.pieces = [];
        this.difficulty = 0;
        
        this.drawEmptyCanvas();
    }

    playAgain() {
        const successModal = document.getElementById('successModal');
        if (successModal) successModal.style.display = 'none';
        
        if (this.currentImage && this.difficulty) {
            this.startGame();
        } else {
            this.reset();
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing puzzle');
    new JigsawPuzzle();
});
