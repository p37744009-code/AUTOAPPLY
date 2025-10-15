// Memory Vault - JavaScript functionality
class MemoryVault {
    constructor() {
        this.memories = JSON.parse(localStorage.getItem('memories')) || [];
        this.currentFiles = [];
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.renderMemories();
        this.setupDragAndDrop();
    }

    setupEventListeners() {
        // File input change
        document.getElementById('fileInput').addEventListener('change', (e) => {
            this.handleFileSelect(e.target.files);
        });

        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setActiveFilter(e.target);
                this.filterMemories(e.target.dataset.filter);
            });
        });

        // Set today's date as default
        document.getElementById('memoryDate').value = new Date().toISOString().split('T')[0];
    }

    setupDragAndDrop() {
        const uploadArea = document.getElementById('uploadArea');
        
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });

        uploadArea.addEventListener('dragleave', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            this.handleFileSelect(e.dataTransfer.files);
        });

        uploadArea.addEventListener('click', () => {
            document.getElementById('fileInput').click();
        });
    }

    handleFileSelect(files) {
        this.currentFiles = Array.from(files);
        if (this.currentFiles.length > 0) {
            this.showMemoryForm();
        }
    }

    showMemoryForm() {
        document.getElementById('memoryForm').style.display = 'block';
        document.getElementById('memoryForm').scrollIntoView({ behavior: 'smooth' });
    }

    cancelMemory() {
        document.getElementById('memoryForm').style.display = 'none';
        document.getElementById('fileInput').value = '';
        this.currentFiles = [];
        this.clearForm();
    }

    clearForm() {
        document.getElementById('memoryTitle').value = '';
        document.getElementById('memoryDescription').value = '';
        document.getElementById('memoryDate').value = new Date().toISOString().split('T')[0];
        document.getElementById('memoryTags').value = '';
    }

    saveMemory() {
        const title = document.getElementById('memoryTitle').value.trim();
        const description = document.getElementById('memoryDescription').value.trim();
        const date = document.getElementById('memoryDate').value;
        const tags = document.getElementById('memoryTags').value.split(',').map(tag => tag.trim()).filter(tag => tag);

        if (!title) {
            alert('Please enter a title for your memory');
            return;
        }

        if (this.currentFiles.length === 0) {
            alert('Please select at least one file');
            return;
        }

        // Process files and create memory
        this.processFilesAndSaveMemory(title, description, date, tags);
    }

    async processFilesAndSaveMemory(title, description, date, tags) {
        const memory = {
            id: Date.now().toString(),
            title,
            description,
            date,
            tags,
            files: [],
            createdAt: new Date().toISOString(),
            isFavorite: false
        };

        // Process each file
        for (let file of this.currentFiles) {
            const fileData = await this.processFile(file);
            memory.files.push(fileData);
        }

        // Add to memories array
        this.memories.unshift(memory);
        this.saveToStorage();
        this.renderMemories();
        this.cancelMemory();
        this.showNotification('Memory saved successfully! 💖');
    }

    processFile(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                resolve({
                    name: file.name,
                    type: file.type,
                    size: file.size,
                    data: e.target.result,
                    isImage: file.type.startsWith('image/'),
                    isVideo: file.type.startsWith('video/')
                });
            };
            reader.readAsDataURL(file);
        });
    }

    renderMemories() {
        const grid = document.getElementById('memoriesGrid');
        
        if (this.memories.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-images"></i>
                    <h3>No memories yet</h3>
                    <p>Upload your first beautiful memory to get started!</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = this.memories.map(memory => this.createMemoryCard(memory)).join('');
    }

    createMemoryCard(memory) {
        const firstFile = memory.files[0];
        const previewContent = this.createPreviewContent(firstFile);
        const tagsHtml = memory.tags.map(tag => `<span class="tag">#${tag}</span>`).join('');

        return `
            <div class="memory-card" onclick="memoryVault.openMemory('${memory.id}')">
                <div class="memory-preview">
                    ${previewContent}
                </div>
                <div class="memory-info">
                    <h3 class="memory-title">${memory.title}</h3>
                    <p class="memory-description">${memory.description}</p>
                    <div class="memory-meta">
                        <span class="memory-date">${this.formatDate(memory.date)}</span>
                        <div class="memory-actions">
                            <button class="memory-action" onclick="event.stopPropagation(); memoryVault.toggleFavorite('${memory.id}')">
                                <i class="fas fa-heart ${memory.isFavorite ? 'favorited' : ''}"></i>
                            </button>
                            <button class="memory-action" onclick="event.stopPropagation(); memoryVault.deleteMemory('${memory.id}')">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                    ${tagsHtml ? `<div class="memory-tags">${tagsHtml}</div>` : ''}
                </div>
            </div>
        `;
    }

    createPreviewContent(file) {
        if (file.isImage) {
            return `<img src="${file.data}" alt="Memory preview" style="width: 100%; height: 100%; object-fit: cover;">`;
        } else if (file.isVideo) {
            return `<video src="${file.data}" style="width: 100%; height: 100%; object-fit: cover;" muted></video>`;
        } else {
            return `<i class="fas fa-file"></i>`;
        }
    }

    openMemory(memoryId) {
        const memory = this.memories.find(m => m.id === memoryId);
        if (!memory) return;

        const modal = document.getElementById('memoryModal');
        const modalBody = document.getElementById('modalBody');
        
        modalBody.innerHTML = this.createMemoryModalContent(memory);
        modal.style.display = 'block';
    }

    createMemoryModalContent(memory) {
        const filesHtml = memory.files.map(file => {
            if (file.isImage) {
                return `<img src="${file.data}" alt="${file.name}" style="max-width: 100%; height: auto; margin: 10px 0; border-radius: 10px;">`;
            } else if (file.isVideo) {
                return `<video src="${file.data}" controls style="max-width: 100%; height: auto; margin: 10px 0; border-radius: 10px;"></video>`;
            } else {
                return `<div class="file-item"><i class="fas fa-file"></i> ${file.name}</div>`;
            }
        }).join('');

        const tagsHtml = memory.tags.map(tag => `<span class="tag">#${tag}</span>`).join('');

        return `
            <div class="memory-detail">
                <h2>${memory.title}</h2>
                <div class="memory-meta-detail">
                    <span><i class="fas fa-calendar"></i> ${this.formatDate(memory.date)}</span>
                    <span><i class="fas fa-clock"></i> ${this.formatTime(memory.createdAt)}</span>
                </div>
                <p class="memory-description-detail">${memory.description}</p>
                ${tagsHtml ? `<div class="memory-tags-detail">${tagsHtml}</div>` : ''}
                <div class="memory-files">
                    ${filesHtml}
                </div>
            </div>
        `;
    }

    closeModal() {
        document.getElementById('memoryModal').style.display = 'none';
    }

    toggleFavorite(memoryId) {
        const memory = this.memories.find(m => m.id === memoryId);
        if (memory) {
            memory.isFavorite = !memory.isFavorite;
            this.saveToStorage();
            this.renderMemories();
        }
    }

    deleteMemory(memoryId) {
        if (confirm('Are you sure you want to delete this memory? This action cannot be undone.')) {
            this.memories = this.memories.filter(m => m.id !== memoryId);
            this.saveToStorage();
            this.renderMemories();
            this.showNotification('Memory deleted');
        }
    }

    setActiveFilter(activeBtn) {
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        activeBtn.classList.add('active');
    }

    filterMemories(filter) {
        let filteredMemories = [...this.memories];
        
        switch(filter) {
            case 'recent':
                filteredMemories = filteredMemories
                    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                    .slice(0, 10);
                break;
            case 'favorites':
                filteredMemories = filteredMemories.filter(m => m.isFavorite);
                break;
            default:
                // Show all
                break;
        }

        this.renderFilteredMemories(filteredMemories);
    }

    renderFilteredMemories(memories) {
        const grid = document.getElementById('memoriesGrid');
        
        if (memories.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-search"></i>
                    <h3>No memories found</h3>
                    <p>Try adjusting your filter or upload some new memories!</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = memories.map(memory => this.createMemoryCard(memory)).join('');
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    formatTime(dateString) {
        const date = new Date(dateString);
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    saveToStorage() {
        localStorage.setItem('memories', JSON.stringify(this.memories));
    }

    showNotification(message) {
        // Create notification element
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(45deg, #667eea, #764ba2);
            color: white;
            padding: 15px 25px;
            border-radius: 10px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.2);
            z-index: 1000;
            animation: slideInRight 0.3s ease;
        `;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }
}

// Add CSS for animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    .memory-action .fas.fa-heart.favorited {
        color: #ff6b6b;
    }
    
    .tag {
        display: inline-block;
        background: rgba(102, 126, 234, 0.1);
        color: #667eea;
        padding: 4px 8px;
        border-radius: 12px;
        font-size: 0.8rem;
        margin: 2px;
    }
    
    .memory-tags {
        margin-top: 10px;
    }
    
    .memory-meta-detail {
        display: flex;
        gap: 20px;
        margin: 15px 0;
        color: #666;
        font-size: 0.9rem;
    }
    
    .memory-meta-detail span {
        display: flex;
        align-items: center;
        gap: 5px;
    }
    
    .memory-description-detail {
        font-size: 1.1rem;
        line-height: 1.6;
        margin: 20px 0;
        color: #333;
    }
    
    .memory-tags-detail {
        margin: 20px 0;
    }
    
    .memory-files {
        margin-top: 20px;
    }
    
    .file-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px;
        background: #f8f9fa;
        border-radius: 8px;
        margin: 5px 0;
    }
`;
document.head.appendChild(style);

// Initialize the app
const memoryVault = new MemoryVault();

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('memoryModal');
    if (event.target === modal) {
        memoryVault.closeModal();
    }
}