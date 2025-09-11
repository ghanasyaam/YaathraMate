// server.js - Express Server with Custom Blockchain
const express = require('express');
const cors = require('cors');
const { TouristBlockchain } = require('./blockchain');
const admin = require("firebase-admin");
const serviceAccount = require("../backend/serviceAccountKey.json"); // Adjust path if needed

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://yatramate-d30c8-default-rtdb.asia-southeast1.firebasedatabase.app",
});

const app = express();
app.use(express.json());
app.use(cors());

const PORT = process.env.PORT || 3000;

const travellerRoutes = require("./travellerRoutes");
// Initialize custom blockchain
const touristBlockchain = new TouristBlockchain();

console.log('🚀 Tourist Blockchain initialized');
console.log('📊 Blockchain Stats:', touristBlockchain.getBlockchainStats());

// Middleware for logging requests
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
});
app.use("/api/travellers", travellerRoutes);


// POST /tourist - Create new tourist ID on blockchain
app.post('/tourist', async (req, res) => {
    try {
        const { id, name, email, nationality } = req.body;
        
        // Validate input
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

        console.log(`Creating tourist ID: ${id}`);
        
        // Create tourist on blockchain
        const result = touristBlockchain.createTourist({
            id,
            name: name.trim(),
            email: email.toLowerCase().trim(),
            nationality: nationality.trim()
        });
        
        console.log(`✅ Tourist ${id} created successfully`);
        
        res.json({
            success: true,
            message: 'Tourist ID created and stored on blockchain',
            data: result.data,
            blockchain: {
                transactionId: result.transactionId,
                blockHash: result.blockHash,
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
        
        console.log(`Verifying tourist ID: ${id}`);
        
        // Get tourist from blockchain (this also creates a verification transaction)
        const result = touristBlockchain.getTourist(id);
        
        console.log(`✅ Tourist ${id} verified successfully`);
        
        res.json({
            success: true,
            data: result.data,
            blockchainVerified: true,
            verificationStatus: '✅ Blockchain Verified',
            blockchain: {
                verified: result.verified,
                verificationCount: result.data.verificationCount,
                lastVerified: result.data.lastVerified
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

// PUT /tourist/:id - Update tourist information
app.put('/tourist/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;
        
        console.log(`Updating tourist ID: ${id}`);
        
        const result = touristBlockchain.updateTourist(id, updateData);
        
        console.log(`✅ Tourist ${id} updated successfully`);
        
        res.json({
            success: true,
            message: 'Tourist information updated on blockchain',
            data: result.data,
            blockchain: {
                transactionId: result.transactionId,
                blockHash: result.blockHash
            }
        });
        
    } catch (error) {
        console.error('❌ Error updating tourist:', error.message);
        res.status(500).json({ 
            error: 'Failed to update tourist information',
            details: error.message 
        });
    }
});

// GET /tourist/:id/history - Get complete transaction history
app.get('/tourist/:id/history', async (req, res) => {
    try {
        const { id } = req.params;
        
        console.log(`Getting history for tourist ID: ${id}`);
        
        const history = touristBlockchain.getTouristHistory(id);
        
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

// GET /tourists - Get all tourists
app.get('/tourists', async (req, res) => {
    try {
        const { nationality } = req.query;
        
        let tourists;
        if (nationality) {
            tourists = touristBlockchain.getTouristsByNationality(nationality);
            console.log(`Retrieved ${tourists.length} tourists with nationality: ${nationality}`);
        } else {
            tourists = touristBlockchain.getAllTourists();
            console.log(`Retrieved all ${tourists.length} tourists`);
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

// GET /blockchain/stats - Get blockchain statistics
app.get('/blockchain/stats', (req, res) => {
    try {
        const stats = touristBlockchain.getBlockchainStats();
        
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

// GET /blockchain/validate - Validate blockchain integrity
app.get('/blockchain/validate', (req, res) => {
    try {
        const isValid = touristBlockchain.isChainValid();
        
        res.json({
            success: true,
            isValid: isValid,
            message: isValid ? 'Blockchain is valid' : 'Blockchain integrity compromised',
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

// POST /blockchain/reset - Reset blockchain (development only)
app.post('/blockchain/reset', (req, res) => {
    try {
        if (process.env.NODE_ENV === 'production') {
            return res.status(403).json({ 
                error: 'Blockchain reset not allowed in production' 
            });
        }
        
        touristBlockchain.resetBlockchain();
        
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

// Health check endpoint
app.get('/health', (req, res) => {
    const stats = touristBlockchain.getBlockchainStats();
    
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        service: 'Custom Blockchain Tourist Verification API',
        blockchain: {
            totalBlocks: stats.totalBlocks,
            totalTourists: stats.totalTourists,
            isValid: stats.isValid
        }
    });
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('🚨 Unhandled error:', error);
    res.status(500).json({
        error: 'Internal server error',
        timestamp: new Date().toISOString()
    });
});

// Handle 404
app.use((req, res) => {
    res.status(404).json({
        error: 'Endpoint not found',
        availableEndpoints: {
            'POST /tourist': 'Create new tourist ID',
            'GET /tourist/:id': 'Verify tourist ID',
            'PUT /tourist/:id': 'Update tourist information',
            'GET /tourist/:id/history': 'Get transaction history',
            'GET /tourists': 'Get all tourists (optional ?nationality=X)',
            'GET /blockchain/stats': 'Get blockchain statistics',
            'GET /blockchain/validate': 'Validate blockchain integrity',
            'GET /health': 'API health check'
        }
    });
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down server...');
    touristBlockchain.saveBlockchain();
    console.log('💾 Blockchain saved to file');
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n🛑 Shutting down server...');
    touristBlockchain.saveBlockchain();
    console.log('💾 Blockchain saved to file');
    process.exit(0);
});

app.listen(PORT, () => {
    console.log(`\n🚀 Custom Blockchain Tourist Verification API`);
    console.log(`📡 Server running on port ${PORT}`);
    console.log(`🏥 Health check: http://localhost:${PORT}/health`);
    console.log(`📊 Blockchain stats: http://localhost:${PORT}/blockchain/stats`);
    console.log(`⛓️  Blockchain is ${touristBlockchain.isChainValid() ? 'VALID' : 'INVALID'}`);
    
    const stats = touristBlockchain.getBlockchainStats();
    console.log(`📦 Total blocks: ${stats.totalBlocks}`);
    console.log(`👥 Total tourists: ${stats.totalTourists}`);
    console.log(`🔗 Total transactions: ${stats.totalTransactions}`);
});

module.exports = app;