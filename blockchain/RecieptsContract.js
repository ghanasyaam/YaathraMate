// ReceiptsContract.js - Hyperledger Fabric Chaincode
'use strict';

const { Contract } = require('fabric-contract-api');

class ReceiptsContract extends Contract {

    // Initialize the ledger with some default data
    async initLedger(ctx) {
        console.info('============= START : Initialize Ledger ===========');
        
        const tourists = [
            {
                id: 'TOURIST001',
                name: 'John Doe',
                email: 'john.doe@email.com',
                nationality: 'USA',
                createdAt: new Date().toISOString(),
                verificationCount: 0
            }
        ];

        for (let i = 0; i < tourists.length; i++) {
            tourists[i].docType = 'tourist';
            await ctx.stub.putState(tourists[i].id, Buffer.from(JSON.stringify(tourists[i])));
            console.info('Added tourist', tourists[i]);
        }
        
        console.info('============= END : Initialize Ledger ===========');
    }

    // Create a new tourist ID
    async createTouristID(ctx, id, name, email, nationality, createdAt) {
        console.info('============= START : Create Tourist ID ===========');

        // Check if tourist ID already exists
        const touristAsBytes = await ctx.stub.getState(id);
        if (touristAsBytes && touristAsBytes.length > 0) {
            throw new Error(`Tourist ID ${id} already exists`);
        }

        // Validate input parameters
        if (!id || !name || !email || !nationality) {
            throw new Error('Missing required parameters');
        }

        const tourist = {
            id,
            name,
            email,
            nationality,
            createdAt: createdAt || new Date().toISOString(),
            verificationCount: 0,
            docType: 'tourist',
            isActive: true
        };

        // Store the tourist data on the blockchain
        await ctx.stub.putState(id, Buffer.from(JSON.stringify(tourist)));
        
        // Create a composite key for querying by nationality
        const nationalityKey = ctx.stub.createCompositeKey('nationality~id', [nationality, id]);
        await ctx.stub.putState(nationalityKey, Buffer.from('\u0000'));

        console.info('============= END : Create Tourist ID ===========');
        return JSON.stringify(tourist);
    }

    // Read a tourist's data
    async readTouristID(ctx, id) {
        console.info('============= START : Read Tourist ID ===========');

        const touristAsBytes = await ctx.stub.getState(id);
        if (!touristAsBytes || touristAsBytes.length === 0) {
            throw new Error(`Tourist ID ${id} does not exist`);
        }

        const tourist = JSON.parse(touristAsBytes.toString());
        
        // Increment verification count
        tourist.verificationCount += 1;
        tourist.lastVerified = new Date().toISOString();
        
        // Update the record with new verification count
        await ctx.stub.putState(id, Buffer.from(JSON.stringify(tourist)));

        console.info('============= END : Read Tourist ID ===========');
        return touristAsBytes.toString();
    }

    // Update tourist information
    async updateTouristID(ctx, id, name, email, nationality) {
        console.info('============= START : Update Tourist ID ===========');

        const touristAsBytes = await ctx.stub.getState(id);
        if (!touristAsBytes || touristAsBytes.length === 0) {
            throw new Error(`Tourist ID ${id} does not exist`);
        }

        const tourist = JSON.parse(touristAsBytes.toString());
        
        // Update fields
        tourist.name = name || tourist.name;
        tourist.email = email || tourist.email;
        tourist.nationality = nationality || tourist.nationality;
        tourist.updatedAt = new Date().toISOString();

        await ctx.stub.putState(id, Buffer.from(JSON.stringify(tourist)));
        
        console.info('============= END : Update Tourist ID ===========');
        return JSON.stringify(tourist);
    }

    // Deactivate a tourist ID
    async deactivateTouristID(ctx, id) {
        console.info('============= START : Deactivate Tourist ID ===========');

        const touristAsBytes = await ctx.stub.getState(id);
        if (!touristAsBytes || touristAsBytes.length === 0) {
            throw new Error(`Tourist ID ${id} does not exist`);
        }

        const tourist = JSON.parse(touristAsBytes.toString());
        tourist.isActive = false;
        tourist.deactivatedAt = new Date().toISOString();

        await ctx.stub.putState(id, Buffer.from(JSON.stringify(tourist)));
        
        console.info('============= END : Deactivate Tourist ID ===========');
        return JSON.stringify(tourist);
    }

    // Get all tourists by nationality
    async getTouristsByNationality(ctx, nationality) {
        console.info('============= START : Get Tourists By Nationality ===========');

        const iterator = await ctx.stub.getStateByPartialCompositeKey('nationality~id', [nationality]);
        const allResults = [];
        
        while (true) {
            const res = await iterator.next();
            if (res.value && res.value.value.toString()) {
                const Key = res.value.key;
                const keyParts = ctx.stub.splitCompositeKey(Key);
                const touristId = keyParts.attributes[1];
                
                const touristAsBytes = await ctx.stub.getState(touristId);
                if (touristAsBytes && touristAsBytes.length > 0) {
                    const tourist = JSON.parse(touristAsBytes.toString());
                    allResults.push(tourist);
                }
            }
            if (res.done) {
                await iterator.close();
                break;
            }
        }

        console.info('============= END : Get Tourists By Nationality ===========');
        return JSON.stringify(allResults);
    }

    // Get transaction history for a tourist
    async getTouristHistory(ctx, id) {
        console.info('============= START : Get Tourist History ===========');

        const iterator = await ctx.stub.getHistoryForKey(id);
        const allResults = [];
        
        while (true) {
            const res = await iterator.next();
            if (res.value && res.value.value.toString()) {
                const jsonRes = {};
                jsonRes.TxId = res.value.tx_id;
                jsonRes.Timestamp = res.value.timestamp;
                jsonRes.IsDelete = res.value.is_delete.toString();
                
                try {
                    jsonRes.Value = JSON.parse(res.value.value.toString('utf8'));
                } catch (err) {
                    console.log(err);
                    jsonRes.Value = res.value.value.toString('utf8');
                }
                
                allResults.push(jsonRes);
            }
            if (res.done) {
                await iterator.close();
                break;
            }
        }

        console.info('============= END : Get Tourist History ===========');
        return JSON.stringify(allResults);
    }

    // Query all tourists
    async queryAllTourists(ctx) {
        console.info('============= START : Query All Tourists ===========');

        const queryString = {
            selector: {
                docType: 'tourist'
            }
        };

        const iterator = await ctx.stub.getQueryResult(JSON.stringify(queryString));
        const allResults = [];

        while (true) {
            const res = await iterator.next();
            if (res.value && res.value.value.toString()) {
                const jsonRes = {};
                jsonRes.Key = res.value.key;
                
                try {
                    jsonRes.Record = JSON.parse(res.value.value.toString('utf8'));
                } catch (err) {
                    console.log(err);
                    jsonRes.Record = res.value.value.toString('utf8');
                }
                
                allResults.push(jsonRes);
            }
            if (res.done) {
                await iterator.close();
                break;
            }
        }

        console.info('============= END : Query All Tourists ===========');
        return JSON.stringify(allResults);
    }
}

module.exports = ReceiptsContract;