// advanced-server.js - Enhanced Express Server with Advanced Blockchain
const express = require('express');
const cors = require('cors');
const { AdvancedTouristBlockchain } = require('./mining');

const app = express();
app.use(express.json());
app.use(cors());

const PORT = process.env.PORT || 3000;

// Initialize advanced blockchain with mining capabilities
const blockchain = new AdvancedTouristBlockchain(2); // Difficulty 2

console.log('🚀 Advanced Tourist Blockchain System initialized');
console.log('⛏️  Mining system active');

// Middleware for request logging
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
});

// POST /tourist - Create new tourist ID (with async mining)
app.post('/tourist', async (req, res) => {
    try {
        const { id, name, email, nationality } = req.body;
        
        if (!id || !name || !email || !nationality) {
            return res.status(400).json({ 
                error: 'Missing required fields: id, name, email, nationality' 
            });
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ error: 'Invalid email format' });
        }

        console.log(`🆕 Creating tourist ID: ${id}`);
        
        // Create tourist using advanced blockchain
        const result = await blockchain.createTourist({
            id,
            name: name.trim(),
            email: email.toLowerCase().trim(),
            nationality: nationality.trim()
        });
        
        console.log(`✅ Tourist ${id} created and mined successfully`);
        
        res.json({
            success: true,
            message: 'Tourist ID created and mined on blockchain',
            data: blockchain.touristDatabase.get(id),
            blockchain: {
                transactionId: result.transactionId,
                blockHash: result.block?.hash,
                miningTime: result.miningTime,
                verified: true
            },
            blockchainVerified: true
        });
        
    } catch (error) {
        console.error('❌ Error creating tourist:', error.message);
        
        if (error.message.includes('already exists')) {
            return res.status(409).json({ 
                error: error.message,
                code: 'TOURIST_EXISTS'
            });
        }
        
        res.status(500).json({ 
            error: 'Failed to create tourist ID',
            details: error.message 
        });
    }
});

// GET /tourist/:id - Retrieve and verify tourist data
app.get('/tourist/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        console.log(`🔍 Verifying tourist ID: ${id}`);
        
        const result = blockchain.getTourist(id);
        
        console.log(`✅ Tourist ${id} verified successfully`);
        
        res.json({
            success: true,
            data: result.data,
            blockchainVerified: true,
            verificationStatus: '✅ Blockchain Verified',
            blockchain: {
                verified: result.verified,
                verificationCount: result.data.verificationCount,
                lastVerified: result.data.lastVerified,
                blockHash: result.data.blockHash
            }
        });
        
    } catch (error) {
        console.error('❌ Error verifying tourist:', error.message);
        
        if (error.message.includes('not found')) {
            return res.status(404).json({ 
                error: 'Tourist ID not found on blockchain',
                code: 'TOURIST_NOT_FOUND'
            });
        }
        
        res.status(500).json({ 
            error: 'Failed to verify tourist ID',
            details: error.message 
        });
    }
});

// GET /tourist/:id/history - Get complete transaction history
app.get('/tourist/:id/history', async (req, res) => {
    try {
        const { id } = req.params;
        
        console.log(`📜 Getting history for tourist ID: ${id}`);
        
        const history = blockchain.getTouristHistory(id);
        
        res.json({
            success: true,
            data: history,
            totalTransactions: history.length,
            blockchainVerified: true
        });
        
    } catch (error) {
        console.error('❌ Error getting tourist history:', error.message);
        res.status(500).json({ 
            error: 'Failed to retrieve tourist history',
            details: error.message 
        });
    }
});

// GET /tourists - Get all tourists with optional filtering
app.get('/tourists', async (req, res) => {
    try {
        const { nationality, limit, offset } = req.query;
        
        let tourists;
        if (nationality) {
            tourists = blockchain.getTouristsByNationality(nationality);
            console.log(`📋 Retrieved ${tourists.length} tourists with nationality: ${nationality}`);
        } else {
            tourists = blockchain.getAllTourists();
            console.log(`📋 Retrieved all ${tourists.length} tourists`);
        }

        // Apply pagination if specified
        if (limit || offset) {
            const start = parseInt(offset) || 0;
            const end = start + (parseInt(limit) || tourists.length);
            tourists = tourists.slice(start, end);
        }
        
        res.json({
            success: true,
            data: tourists,
            count: tourists.length,
            blockchainVerified: true
        });
        
    } catch (error) {
        console.error('❌ Error getting tourists:', error.message);
        res.status(500).json({ 
            error: 'Failed to retrieve tourists',
            details: error.message 
        });
    }
});

// GET /blockchain/stats - Get comprehensive blockchain statistics
app.get('/blockchain/stats', (req, res) => {
    try {
        const stats = blockchain.getBlockchainAnalytics();
        
        res.json({
            success: true,
            stats: stats,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('❌ Error getting blockchain stats:', error.message);
        res.status(500).json({ 
            error: 'Failed to get blockchain statistics',
            details: error.message 
        });
    }
});

// GET /blockchain/performance - Get performance metrics
app.get('/blockchain/performance', (req, res) => {
    try {
        const metrics = blockchain.getPerformanceMetrics();
        
        res.json({
            success: true,
            metrics: metrics,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('❌ Error getting performance metrics:', error.message);
        res.status(500).json({ 
            error: 'Failed to get performance metrics',
            details: error.message 
        });
    }
});

// GET /blockchain/validate - Validate blockchain integrity
app.get('/blockchain/validate', (req, res) => {
    try {
        const isValid = blockchain.isChainValid();
        
        res.json({
            success: true,
            isValid: isValid,
            message: isValid ? 'Blockchain integrity verified' : 'Blockchain integrity compromised',
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('❌ Error validating blockchain:', error.message);
        res.status(500).json({ 
            error: 'Failed to validate blockchain',
            details: error.message 
        });
    }
});

// POST /blockchain/mine - Manually trigger mining
app.post('/blockchain/mine', async (req, res) => {
    try {
        if (blockchain.transactionPool.length === 0) {
            return res.json({
                success: false,
                message: 'No transactions in pool to mine'
            });
        }

        console.log('⛏️  Manual mining triggered');
        
        // Move transactions from pool to pending
        blockchain.pendingTransactions = [...blockchain.transactionPool];
        blockchain.transactionPool = [];
        
        const result = await blockchain.minePendingTransactionsAsync();
        
        res.json({
            success: true,
            message: 'Block mined successfully',
            block: {
                hash: result.block.hash,
                transactions: result.block.transactions.length,
                miningTime: result.miningTime,
                nonce: result.block.nonce
            }
        });
        
    } catch (error) {
        console.error('❌ Error mining block:', error.message);
        res.status(500).json({ 
            error: 'Failed to mine block',
            details: error.message 
        });
    }
});

// POST /blockchain/backup - Create blockchain backup
app.post('/blockchain/backup', (req, res) => {
    try {
        const backup = blockchain.createBackup();
        
        res.json({
            success: true,
            message: 'Blockchain backup created',
            backup: backup
        });
        
    } catch (error) {
        console.error('❌ Error creating backup:', error.message);
        res.status(500).json({ 
            error: 'Failed to create backup',
            details: error.message 
        });
    }
});

// POST /blockchain/export - Export blockchain data
app.get('/blockchain/export', (req, res) => {
    try {
        const exportData = blockchain.exportBlockchain();
        
        // Set headers for file download
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename=blockchain-export.json');
        
        res.json(exportData);
        
    } catch (error) {
        console.error('❌ Error exporting blockchain:', error.message);
        res.status(500).json({ 
            error: 'Failed to export blockchain',
            details: error.message 
        });
    }
});

// POST /blockchain/reset - Reset blockchain (development only)
app.post('/blockchain/reset', (req, res) => {
    try {
        if (process.env.NODE_ENV === 'production') {
            return res.status(403).json({ 
                error: 'Blockchain reset not allowed in production' 
            });
        }
        
        blockchain.resetBlockchain();
        
        res.json({
            success: true,
            message: 'Blockchain reset successfully',
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('❌ Error resetting blockchain:', error.message);
        res.status(500).json({ 
            error: 'Failed to reset blockchain',
            details: error.message 
        });
    }
});

// GET /mining/stats - Get mining statistics
app.get('/mining/stats', (req, res) => {
    try {
        const miningStats = blockchain.miner.getMiningStats();
        
        res.json({
            success: true,
            stats: miningStats,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('❌ Error getting mining stats:', error.message);
        res.status(500).json({ 
            error: 'Failed to get mining statistics',
            details: error.message 
        });
    }
});

// Health check endpoint with enhanced information
app.get('/health', (req, res) => {
    try {
        const stats = blockchain.getBlockchainAnalytics();
        const performance = blockchain.getPerformanceMetrics();
        
        res.json({ 
            status: 'OK', 
            timestamp: new Date().toISOString(),
            service: 'Advanced Tourist Blockchain Verification API',
            blockchain: {
                totalBlocks: stats.totalBlocks,
                totalTourists: stats.totalTourists,
                totalTransactions: stats.totalTransactions,
                isValid: stats.chainValid,
                difficulty: stats.difficulty
            },
            mining: {
                totalBlocksMined: stats.miningStats.totalBlocksMined,
                averageMiningTime: stats.miningStats.averageMiningTime,
                hashRate: stats.miningStats.hashRate
            },
            performance: {
                validationTime: performance.validationTime,
                memoryUsage: performance.memoryUsage
            }
        });
    } catch (error) {
        res.status(500).json({
            status: 'ERROR',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('🚨 Unhandled error:', error);
    res.status(500).json({
        error: 'Internal server error',
        timestamp: new Date().toISOString()
    });
});

// Handle 404 with enhanced endpoint information
app.use((req, res) => {
    res.status(404).json({
        error: 'Endpoint not found',
        availableEndpoints: {
            'POST /tourist': 'Create new tourist ID',
            'GET /tourist/:id': 'Verify tourist ID',
            'GET /tourist/:id/history': 'Get transaction history',
            'GET /tourists': 'Get all tourists (supports ?nationality=X&limit=N&offset=N)',
            'GET /blockchain/stats': 'Get comprehensive blockchain analytics',
            'GET /blockchain/performance': 'Get performance metrics',
            'GET /blockchain/validate': 'Validate blockchain integrity',
            'GET /blockchain/export': 'Export blockchain data',
            'POST /blockchain/mine': 'Manually trigger mining',
            'POST /blockchain/backup': 'Create blockchain backup',
            'GET /mining/stats': 'Get mining statistics',
            'GET /health': 'API health check with detailed info'
        }
    });
});

// Graceful shutdown with enhanced cleanup
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down server...');
    console.log('💾 Saving blockchain...');
    blockchain.saveBlockchain();
    console.log('📊 Final stats:', blockchain.getBlockchainAnalytics());
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n🛑 Server terminated');
    blockchain.saveBlockchain();
    process.exit(0);
});

app.listen(PORT, () => {
    console.log(`\n🌟 Advanced Tourist Blockchain Verification System`);
    console.log(`📡 Server running on port ${PORT}`);
    console.log(`🏥 Health check: http://localhost:${PORT}/health`);
    console.log(`📊 Analytics: http://localhost:${PORT}/blockchain/stats`);
    console.log(`⚡ Performance: http://localhost:${PORT}/blockchain/performance`);
    console.log(`⛏️  Mining stats: http://localhost:${PORT}/mining/stats`);
    
    const stats = blockchain.getBlockchainAnalytics();
    console.log(`\n📈 System Status:`);
    console.log(`   ⛓️  Blockchain: ${stats.chainValid ? 'VALID' : 'INVALID'}`);
    console.log(`   📦 Blocks: ${stats.totalBlocks}`);
    console.log(`   👥 Tourists: ${stats.totalTourists}`);
    console.log(`   🔗 Transactions: ${stats.totalTransactions}`);
    console.log(`   🎯 Difficulty: ${stats.difficulty}`);
    console.log(`   ⛏️  Mining: ${stats.miningStats.totalBlocksMined} blocks mined`);
});

module.exports = app;