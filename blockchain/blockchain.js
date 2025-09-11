// blockchain.js - Custom Blockchain Implementation
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

class Transaction {
    constructor(type, data, timestamp = Date.now()) {
        this.type = type; // 'CREATE_TOURIST', 'UPDATE_TOURIST', 'VERIFY_TOURIST'
        this.data = data;
        this.timestamp = timestamp;
        this.id = this.calculateHash();
    }

    calculateHash() {
        return crypto
            .createHash('sha256')
            .update(this.type + JSON.stringify(this.data) + this.timestamp)
            .digest('hex');
    }
}

class Block {
    constructor(timestamp, transactions, previousHash = '') {
        this.timestamp = timestamp;
        this.transactions = transactions;
        this.previousHash = previousHash;
        this.nonce = 0;
        this.hash = this.calculateHash();
    }

    calculateHash() {
        return crypto
            .createHash('sha256')
            .update(
                this.previousHash +
                this.timestamp +
                JSON.stringify(this.transactions) +
                this.nonce
            )
            .digest('hex');
    }

    mineBlock(difficulty) {
        const target = Array(difficulty + 1).join('0');
        
        while (this.hash.substring(0, difficulty) !== target) {
            this.nonce++;
            this.hash = this.calculateHash();
        }

        console.log(`Block mined: ${this.hash}`);
    }

    hasValidTransactions() {
        for (const tx of this.transactions) {
            if (!tx.id || typeof tx.data !== 'object') {
                return false;
            }
        }
        return true;
    }
}

class TouristBlockchain {
    constructor() {
        this.chain = [this.createGenesisBlock()];
        this.difficulty = 2;
        this.pendingTransactions = [];
        this.touristDatabase = new Map(); // In-memory database for quick lookups
        this.blockchainFile = path.join(__dirname, 'blockchain.json');
        this.loadBlockchain();
    }

    createGenesisBlock() {
        const genesisTransaction = new Transaction('GENESIS', {
            message: 'Tourist Blockchain Genesis Block',
            creator: 'System',
            timestamp: Date.now()
        });

        return new Block(Date.now(), [genesisTransaction], '0');
    }

    getLatestBlock() {
        return this.chain[this.chain.length - 1];
    }

    addTransaction(transaction) {
        if (!transaction.id || !transaction.type || !transaction.data) {
            throw new Error('Transaction must include valid id, type, and data');
        }

        this.pendingTransactions.push(transaction);
    }

    minePendingTransactions() {
        if (this.pendingTransactions.length === 0) {
            throw new Error('No pending transactions to mine');
        }

        const block = new Block(
            Date.now(),
            this.pendingTransactions,
            this.getLatestBlock().hash
        );

        block.mineBlock(this.difficulty);
        
        console.log('Block successfully mined!');
        this.chain.push(block);
        
        // Update tourist database
        this.updateTouristDatabase(block);
        
        // Save blockchain to file
        this.saveBlockchain();
        
        this.pendingTransactions = [];
        return block;
    }

    updateTouristDatabase(block) {
        for (const transaction of block.transactions) {
            switch (transaction.type) {
                case 'CREATE_TOURIST':
                    this.touristDatabase.set(transaction.data.id, {
                        ...transaction.data,
                        blockHash: block.hash,
                        transactionId: transaction.id,
                        createdAt: transaction.timestamp,
                        verificationCount: 0
                    });
                    break;
                    
                case 'VERIFY_TOURIST':
                    const tourist = this.touristDatabase.get(transaction.data.touristId);
                    if (tourist) {
                        tourist.verificationCount = (tourist.verificationCount || 0) + 1;
                        tourist.lastVerified = transaction.timestamp;
                    }
                    break;
                    
                case 'UPDATE_TOURIST':
                    const existingTourist = this.touristDatabase.get(transaction.data.id);
                    if (existingTourist) {
                        this.touristDatabase.set(transaction.data.id, {
                            ...existingTourist,
                            ...transaction.data,
                            updatedAt: transaction.timestamp
                        });
                    }
                    break;
            }
        }
    }

    createTourist(touristData) {
        // Validate required fields
        const { id, name, email, nationality } = touristData;
        if (!id || !name || !email || !nationality) {
            throw new Error('Missing required tourist data');
        }

        // Check if tourist already exists
        if (this.touristDatabase.has(id)) {
            throw new Error(`Tourist with ID ${id} already exists`);
        }

        // Create transaction
        const transaction = new Transaction('CREATE_TOURIST', touristData);
        this.addTransaction(transaction);
        
        // Mine the block
        const block = this.minePendingTransactions();
        
        return {
            success: true,
            touristId: id,
            transactionId: transaction.id,
            blockHash: block.hash,
            data: this.touristDatabase.get(id)
        };
    }

    getTourist(touristId) {
        const tourist = this.touristDatabase.get(touristId);
        if (!tourist) {
            throw new Error(`Tourist with ID ${touristId} not found`);
        }

        // Create verification transaction
        const verifyTransaction = new Transaction('VERIFY_TOURIST', {
            touristId: touristId,
            verifiedAt: Date.now()
        });

        this.addTransaction(verifyTransaction);
        this.minePendingTransactions();

        return {
            success: true,
            data: this.touristDatabase.get(touristId),
            verified: true,
            blockchainVerified: true
        };
    }

    updateTourist(touristId, updateData) {
        if (!this.touristDatabase.has(touristId)) {
            throw new Error(`Tourist with ID ${touristId} not found`);
        }

        const transaction = new Transaction('UPDATE_TOURIST', {
            id: touristId,
            ...updateData
        });

        this.addTransaction(transaction);
        const block = this.minePendingTransactions();

        return {
            success: true,
            data: this.touristDatabase.get(touristId),
            blockHash: block.hash,
            transactionId: transaction.id
        };
    }

    getTouristHistory(touristId) {
        const history = [];
        
        for (const block of this.chain) {
            for (const transaction of block.transactions) {
                if (transaction.data.id === touristId || 
                    transaction.data.touristId === touristId) {
                    history.push({
                        blockHash: block.hash,
                        transactionId: transaction.id,
                        type: transaction.type,
                        timestamp: transaction.timestamp,
                        data: transaction.data,
                        blockTimestamp: block.timestamp
                    });
                }
            }
        }

        return history.sort((a, b) => b.timestamp - a.timestamp);
    }

    getAllTourists() {
        return Array.from(this.touristDatabase.values());
    }

    getTouristsByNationality(nationality) {
        return Array.from(this.touristDatabase.values())
            .filter(tourist => tourist.nationality === nationality);
    }

    isChainValid() {
        for (let i = 1; i < this.chain.length; i++) {
            const currentBlock = this.chain[i];
            const previousBlock = this.chain[i - 1];

            if (!currentBlock.hasValidTransactions()) {
                console.log('Invalid transactions found');
                return false;
            }

            if (currentBlock.hash !== currentBlock.calculateHash()) {
                console.log('Current block hash is invalid');
                return false;
            }

            if (currentBlock.previousHash !== previousBlock.hash) {
                console.log('Previous block hash is invalid');
                return false;
            }
        }

        return true;
    }

    getBlockchainStats() {
        return {
            totalBlocks: this.chain.length,
            totalTourists: this.touristDatabase.size,
            totalTransactions: this.chain.reduce((total, block) => 
                total + block.transactions.length, 0),
            difficulty: this.difficulty,
            isValid: this.isChainValid(),
            lastBlockHash: this.getLatestBlock().hash,
            pendingTransactions: this.pendingTransactions.length
        };
    }

    saveBlockchain() {
        try {
            const blockchainData = {
                chain: this.chain,
                touristDatabase: Array.from(this.touristDatabase.entries()),
                lastSaved: Date.now()
            };
            
            fs.writeFileSync(this.blockchainFile, JSON.stringify(blockchainData, null, 2));
            console.log('Blockchain saved to file');
        } catch (error) {
            console.error('Error saving blockchain:', error);
        }
    }

    loadBlockchain() {
        try {
            if (fs.existsSync(this.blockchainFile)) {
                const data = JSON.parse(fs.readFileSync(this.blockchainFile, 'utf8'));
                
                // Restore blockchain
                this.chain = data.chain.map(blockData => {
                    const block = new Block(
                        blockData.timestamp,
                        blockData.transactions,
                        blockData.previousHash
                    );
                    block.hash = blockData.hash;
                    block.nonce = blockData.nonce;
                    return block;
                });
                
                // Restore tourist database
                this.touristDatabase = new Map(data.touristDatabase);
                
                console.log('Blockchain loaded from file');
                console.log(`Loaded ${this.chain.length} blocks and ${this.touristDatabase.size} tourists`);
            }
        } catch (error) {
            console.error('Error loading blockchain:', error);
            console.log('Starting with fresh blockchain');
        }
    }

    // Utility method to reset blockchain (for development)
    resetBlockchain() {
        this.chain = [this.createGenesisBlock()];
        this.touristDatabase.clear();
        this.pendingTransactions = [];
        
        if (fs.existsSync(this.blockchainFile)) {
            fs.unlinkSync(this.blockchainFile);
        }
        
        console.log('Blockchain reset successfully');
    }
}

module.exports = { TouristBlockchain, Transaction, Block };