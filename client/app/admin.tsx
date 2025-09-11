import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  StyleSheet,
  ActivityIndicator,
  Modal,
  RefreshControl,
  Dimensions,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

// Configuration
const API_BASE_URL = 'http://localhost:3000'; // Change this to your server URL

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  
  // Dashboard state
  const [blockchainStats, setBlockchainStats] = useState(null);
  
  // Create tourist state
  const [newTourist, setNewTourist] = useState({
    id: '',
    name: '',
    email: '',
    nationality: '',
  });
  
  // Form validation errors
  const [validationErrors, setValidationErrors] = useState({});
  
  // Search/verify tourist state
  const [searchId, setSearchId] = useState('');
  const [touristData, setTouristData] = useState(null);
  
  // All tourists state
  const [allTourists, setAllTourists] = useState([]);
  const [nationalityFilter, setNationalityFilter] = useState('');
  
  // History modal state
  const [historyModal, setHistoryModal] = useState(false);
  const [touristHistory, setTouristHistory] = useState([]);
  const [historyTouristId, setHistoryTouristId] = useState('');

  // Form validation functions
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validateTouristForm = () => {
    const errors = {};
    
    // ID validation
    if (!newTourist.id.trim()) {
      errors.id = 'Tourist ID is required';
    } else if (newTourist.id.length < 3) {
      errors.id = 'Tourist ID must be at least 3 characters';
    } else if (!/^[a-zA-Z0-9_-]+$/.test(newTourist.id)) {
      errors.id = 'Tourist ID can only contain letters, numbers, hyphens, and underscores';
    }
    
    // Name validation
    if (!newTourist.name.trim()) {
      errors.name = 'Full name is required';
    } else if (newTourist.name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters';
    } else if (!/^[a-zA-Z\s]+$/.test(newTourist.name)) {
      errors.name = 'Name can only contain letters and spaces';
    }
    
    // Email validation
    if (!newTourist.email.trim()) {
      errors.email = 'Email is required';
    } else if (!validateEmail(newTourist.email.trim())) {
      errors.email = 'Please enter a valid email address';
    }
    
    // Nationality validation
    if (!newTourist.nationality.trim()) {
      errors.nationality = 'Nationality is required';
    } else if (newTourist.nationality.trim().length < 2) {
      errors.nationality = 'Nationality must be at least 2 characters';
    } else if (!/^[a-zA-Z\s]+$/.test(newTourist.nationality)) {
      errors.nationality = 'Nationality can only contain letters and spaces';
    }
    
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateSearchId = () => {
    if (!searchId.trim()) {
      Alert.alert('Validation Error', 'Please enter a tourist ID to search');
      return false;
    }
    if (searchId.length < 3) {
      Alert.alert('Validation Error', 'Tourist ID must be at least 3 characters');
      return false;
    }
    return true;
  };

  // Fetch blockchain stats
  const fetchBlockchainStats = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/blockchain/stats`);
      const data = await response.json();
      if (data.success) {
        setBlockchainStats(data.stats);
      }
    } catch (error) {
      console.error('Error fetching blockchain stats:', error);
    }
  };

  // Create new tourist
  const createTourist = async () => {
    if (!validateTouristForm()) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/tourist`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...newTourist,
          name: newTourist.name.trim(),
          email: newTourist.email.toLowerCase().trim(),
          nationality: newTourist.nationality.trim(),
        }),
      });
      
      const data = await response.json();
      
      if (response.ok && data.success) {
        Alert.alert('Success! 🎉', 'Tourist ID created successfully on blockchain!', [
          { text: 'OK', onPress: () => {
            setNewTourist({ id: '', name: '', email: '', nationality: '' });
            setValidationErrors({});
            fetchBlockchainStats();
          }}
        ]);
      } else {
        Alert.alert('Error', data.error || 'Failed to create tourist');
      }
    } catch (error) {
      Alert.alert('Network Error', 'Unable to connect to the server. Please check your connection.');
      console.error('Create tourist error:', error);
    }
    setLoading(false);
  };

  // Search/verify tourist
  const searchTourist = async () => {
    if (!validateSearchId()) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/tourist/${searchId.trim()}`);
      const data = await response.json();
      
      if (response.ok && data.success) {
        setTouristData(data);
        Alert.alert('Verification Successful ✅', 'Tourist verified on blockchain!');
      } else {
        setTouristData(null);
        Alert.alert('Verification Failed ❌', data.error || 'Tourist not found on blockchain');
      }
    } catch (error) {
      Alert.alert('Network Error', 'Unable to connect to the server. Please check your connection.');
      console.error('Search tourist error:', error);
    }
    setLoading(false);
  };

  // Fetch all tourists
  const fetchAllTourists = async () => {
    setLoading(true);
    try {
      let url = `${API_BASE_URL}/tourists`;
      if (nationalityFilter.trim()) {
        if (!/^[a-zA-Z\s]+$/.test(nationalityFilter.trim())) {
          Alert.alert('Validation Error', 'Nationality filter can only contain letters and spaces');
          setLoading(false);
          return;
        }
        url += `?nationality=${encodeURIComponent(nationalityFilter.trim())}`;
      }
      
      const response = await fetch(url);
      const data = await response.json();
      
      if (response.ok && data.success) {
        setAllTourists(data.data);
      } else {
        Alert.alert('Error', data.error || 'Failed to fetch tourists');
      }
    } catch (error) {
      Alert.alert('Network Error', 'Unable to connect to the server. Please check your connection.');
      console.error('Fetch tourists error:', error);
    }
    setLoading(false);
  };

  // Fetch tourist history
  const fetchTouristHistory = async (touristId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/tourist/${touristId}/history`);
      const data = await response.json();
      
      if (response.ok && data.success) {
        setTouristHistory(data.data);
        setHistoryTouristId(touristId);
        setHistoryModal(true);
      } else {
        Alert.alert('Error', data.error || 'Failed to fetch history');
      }
    } catch (error) {
      Alert.alert('Network Error', 'Unable to connect to the server. Please check your connection.');
      console.error('Fetch history error:', error);
    }
  };

  // Validate blockchain
  const validateBlockchain = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/blockchain/validate`);
      const data = await response.json();
      
      if (response.ok && data.success) {
        Alert.alert(
          'Blockchain Validation Results',
          `Status: ${data.isValid ? '✅ VALID' : '❌ INVALID'}\n\n${data.message}`,
          [{ text: 'OK', style: 'default' }]
        );
      } else {
        Alert.alert('Error', data.error || 'Failed to validate blockchain');
      }
    } catch (error) {
      Alert.alert('Network Error', 'Unable to connect to the server. Please check your connection.');
      console.error('Validate blockchain error:', error);
    }
    setLoading(false);
  };

  // Refresh data
  const onRefresh = async () => {
    setRefreshing(true);
    await fetchBlockchainStats();
    if (activeTab === 'tourists') {
      await fetchAllTourists();
    }
    setRefreshing(false);
  };

  // Load initial data
  useEffect(() => {
    fetchBlockchainStats();
  }, []);

  useEffect(() => {
    if (activeTab === 'tourists') {
      fetchAllTourists();
    }
  }, [activeTab]);

  // Clear validation errors when switching tabs
  useEffect(() => {
    setValidationErrors({});
  }, [activeTab]);

  // Render input field with validation
  const renderInputField = (label, value, onChangeText, placeholder, keyboardType = 'default', autoCapitalize = 'words', fieldKey) => (
    <View style={styles.inputContainer}>
      <Text style={styles.inputLabel}>
        {label} <Text style={styles.required}>*</Text>
      </Text>
      <TextInput
        style={[
          styles.textInput,
          validationErrors[fieldKey] && styles.textInputError
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        placeholderTextColor="#999"
      />
      {validationErrors[fieldKey] && (
        <Text style={styles.errorText}>{validationErrors[fieldKey]}</Text>
      )}
    </View>
  );

  // Render dashboard tab
  const renderDashboard = () => (
    <ScrollView 
      style={styles.tabContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.welcomeSection}>
        <Text style={styles.welcomeTitle}>Blockchain Dashboard</Text>
        <Text style={styles.welcomeSubtitle}>Monitor your tourist verification system</Text>
      </View>
      
      {blockchainStats ? (
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, styles.statCardPrimary]}>
            <Text style={styles.statNumber}>{blockchainStats.totalBlocks}</Text>
            <Text style={styles.statLabel}>Total Blocks</Text>
            <Text style={styles.statIcon}>🔗</Text>
          </View>
          
          <View style={[styles.statCard, styles.statCardSuccess]}>
            <Text style={styles.statNumber}>{blockchainStats.totalTourists}</Text>
            <Text style={styles.statLabel}>Verified Tourists</Text>
            <Text style={styles.statIcon}>👥</Text>
          </View>
          
          <View style={[styles.statCard, styles.statCardWarning]}>
            <Text style={styles.statNumber}>{blockchainStats.totalTransactions}</Text>
            <Text style={styles.statLabel}>Transactions</Text>
            <Text style={styles.statIcon}>📊</Text>
          </View>
          
          <View style={[styles.statCard, blockchainStats.isValid ? styles.statCardValid : styles.statCardInvalid]}>
            <Text style={styles.statStatus}>
              {blockchainStats.isValid ? '✅ VALID' : '❌ INVALID'}
            </Text>
            <Text style={styles.statLabel}>Chain Status</Text>
            <Text style={styles.statIcon}>🔐</Text>
          </View>
        </View>
      ) : (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#667eea" />
          <Text style={styles.loadingText}>Loading blockchain stats...</Text>
        </View>
      )}
      
      <TouchableOpacity style={styles.validateButton} onPress={validateBlockchain} disabled={loading}>
        <LinearGradient
          colors={['#f093fb', '#f5576c']}
          style={styles.gradientButton}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 0}}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <Text style={styles.buttonText}>🔍 Validate Blockchain</Text>
            </>
          )}
        </LinearGradient>
      </TouchableOpacity>
    </ScrollView>
  );

  // Render create tourist tab
  const renderCreateTourist = () => (
    <KeyboardAvoidingView 
      style={styles.flex1} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
        <View style={styles.welcomeSection}>
          <Text style={styles.welcomeTitle}>Create New Tourist</Text>
          <Text style={styles.welcomeSubtitle}>Add a new tourist to the blockchain</Text>
        </View>
        
        <View style={styles.formCard}>
          {renderInputField(
            'Tourist ID',
            newTourist.id,
            (text) => setNewTourist({...newTourist, id: text}),
            'Enter unique tourist ID (e.g., TID001)',
            'default',
            'none',
            'id'
          )}
          
          {renderInputField(
            'Full Name',
            newTourist.name,
            (text) => setNewTourist({...newTourist, name: text}),
            'Enter tourist\'s full name',
            'default',
            'words',
            'name'
          )}
          
          {renderInputField(
            'Email Address',
            newTourist.email,
            (text) => setNewTourist({...newTourist, email: text}),
            'Enter email address',
            'email-address',
            'none',
            'email'
          )}
          
          {renderInputField(
            'Nationality',
            newTourist.nationality,
            (text) => setNewTourist({...newTourist, nationality: text}),
            'Enter nationality',
            'default',
            'words',
            'nationality'
          )}
          
          <TouchableOpacity style={styles.createButton} onPress={createTourist} disabled={loading}>
            <LinearGradient
              colors={['#667eea', '#764ba2']}
              style={styles.gradientButton}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.buttonText}>🚀 Create Tourist ID</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  // Render verify tourist tab
  const renderVerifyTourist = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={styles.welcomeSection}>
        <Text style={styles.welcomeTitle}>Verify Tourist ID</Text>
        <Text style={styles.welcomeSubtitle}>Search and verify tourist information</Text>
      </View>
      
      <View style={styles.formCard}>
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Tourist ID</Text>
          <TextInput
            style={styles.textInput}
            value={searchId}
            onChangeText={setSearchId}
            placeholder="Enter tourist ID to verify"
            autoCapitalize="none"
            placeholderTextColor="#999"
          />
        </View>
        
        <TouchableOpacity style={styles.verifyButton} onPress={searchTourist} disabled={loading}>
          <LinearGradient
            colors={['#4facfe', '#00f2fe']}
            style={styles.gradientButton}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.buttonText}>🔍 Verify Tourist</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
        
        {touristData && (
          <View style={styles.verificationCard}>
            <View style={styles.verificationHeader}>
              <Text style={styles.verificationTitle}>✅ Verification Successful</Text>
              <Text style={styles.verificationBadge}>BLOCKCHAIN VERIFIED</Text>
            </View>
            
            <View style={styles.touristInfoGrid}>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>ID</Text>
                <Text style={styles.infoValue}>{touristData.data.id}</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Name</Text>
                <Text style={styles.infoValue}>{touristData.data.name}</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Email</Text>
                <Text style={styles.infoValue}>{touristData.data.email}</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Nationality</Text>
                <Text style={styles.infoValue}>{touristData.data.nationality}</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Verifications</Text>
                <Text style={styles.infoValue}>{touristData.data.verificationCount}</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Last Verified</Text>
                <Text style={styles.infoValue}>
                  {new Date(touristData.data.lastVerified).toLocaleDateString()}
                </Text>
              </View>
            </View>
            
            <TouchableOpacity 
              style={styles.historyButton} 
              onPress={() => fetchTouristHistory(touristData.data.id)}
            >
              <Text style={styles.historyButtonText}>📋 View Transaction History</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollView>
  );

  // Render tourists list tab
  const renderTouristsList = () => (
    <ScrollView 
      style={styles.tabContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.welcomeSection}>
        <Text style={styles.welcomeTitle}>All Tourists</Text>
        <Text style={styles.welcomeSubtitle}>Browse and manage registered tourists</Text>
      </View>
      
      <View style={styles.formCard}>
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Filter by Nationality (Optional)</Text>
          <TextInput
            style={styles.textInput}
            value={nationalityFilter}
            onChangeText={setNationalityFilter}
            placeholder="Enter nationality to filter results"
            autoCapitalize="words"
            placeholderTextColor="#999"
          />
        </View>
        
        <TouchableOpacity style={styles.loadButton} onPress={fetchAllTourists} disabled={loading}>
          <LinearGradient
            colors={['#a8edea', '#fed6e3']}
            style={styles.gradientButton}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
          >
            {loading ? (
              <ActivityIndicator color="#333" />
            ) : (
              <Text style={[styles.buttonText, { color: '#333' }]}>📊 Load Tourists</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
        
        {allTourists.length > 0 && (
          <View style={styles.resultsHeader}>
            <Text style={styles.resultsCount}>Found {allTourists.length} tourists</Text>
          </View>
        )}
        
        <View style={styles.touristsContainer}>
          {allTourists.map((tourist, index) => (
            <View key={index} style={styles.touristCard}>
              <LinearGradient
                colors={['#ffecd2', '#fcb69f']}
                style={styles.touristCardGradient}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 0}}
              >
                <View style={styles.touristCardHeader}>
                  <Text style={styles.touristId}>🆔 {tourist.id}</Text>
                  <Text style={styles.verificationBadgeSmall}>✅ {tourist.verificationCount}</Text>
                </View>
                
                <Text style={styles.touristName}>{tourist.name}</Text>
                
                <View style={styles.touristDetails}>
                  <Text style={styles.touristInfo}>📧 {tourist.email}</Text>
                  <Text style={styles.touristInfo}>🌍 {tourist.nationality}</Text>
                </View>
                
                <TouchableOpacity 
                  style={styles.miniHistoryButton}
                  onPress={() => fetchTouristHistory(tourist.id)}
                >
                  <Text style={styles.miniHistoryButtonText}>View History</Text>
                </TouchableOpacity>
              </LinearGradient>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#667eea" />
      
      {/* Header */}
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.header}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 0}}
      >
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerTitle}>🔗 Blockchain Admin</Text>
            <Text style={styles.headerSubtitle}>Tourist Verification System</Text>
          </View>
          <TouchableOpacity onPress={() => router.replace('/main')} style={styles.backButton}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        {[
          { key: 'dashboard', label: '📊 Dashboard', icon: '📊' },
          { key: 'create', label: '➕ Create', icon: '➕' },
          { key: 'verify', label: '✅ Verify', icon: '✅' },
          { key: 'tourists', label: '👥 All', icon: '👥' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.activeTab]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Text style={styles.tabIcon}>{tab.icon}</Text>
            <Text style={[styles.tabText, activeTab === tab.key && styles.activeTabText]}>
              {tab.label.split(' ')[1]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Tab Content */}
      {activeTab === 'dashboard' && renderDashboard()}
      {activeTab === 'create' && renderCreateTourist()}
      {activeTab === 'verify' && renderVerifyTourist()}
      {activeTab === 'tourists' && renderTouristsList()}

      {/* History Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={historyModal}
        onRequestClose={() => setHistoryModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <LinearGradient
              colors={['#667eea', '#764ba2']}
              style={styles.modalHeader}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
            >
              <View>
                <Text style={styles.modalTitle}>📋 Transaction History</Text>
                <Text style={styles.modalSubtitle}>Tourist ID: {historyTouristId}</Text>
              </View>
              <TouchableOpacity onPress={() => setHistoryModal(false)} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </LinearGradient>
            
            <ScrollView style={styles.historyList} showsVerticalScrollIndicator={false}>
              {touristHistory.map((transaction, index) => (
                <View key={index} style={styles.historyItem}>
                  <LinearGradient
                    colors={['#ffecd2', '#fcb69f']}
                    style={styles.historyItemGradient}
                    start={{x: 0, y: 0}}
                    end={{x: 1, y: 0}}
                  >
                    <View style={styles.historyItemHeader}>
                      <Text style={styles.historyType}>{transaction.type}</Text>
                      <Text style={styles.historyTime}>
                        {new Date(transaction.timestamp).toLocaleDateString()}
                      </Text>
                    </View>
                    <Text style={styles.historyHash}>
                      🔗 Block: {transaction.blockHash?.substring(0, 16)}...
                    </Text>
                  </LinearGradient>
                </View>
              ))}
              {touristHistory.length === 0 && (
                <Text style={styles.noHistoryText}>No transaction history found</Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9ff',
  },
  flex1: {
    flex: 1,
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    marginTop: 4,
  },
  backButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  backButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    marginHorizontal: 20,
    marginTop: -10,
    borderRadius: 15,
    padding: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 10,
  },
  activeTab: {
    backgroundColor: '#667eea',
  },
  tabIcon: {
    fontSize: 16,
    marginBottom: 4,
  },
  tabText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
  },
  activeTabText: {
    color: 'white',
  },
  tabContent: {
    flex: 1,
    padding: 20,
  },
  welcomeSection: {
    marginBottom: 25,
  },
  welcomeTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  welcomeSubtitle: {
    fontSize: 16,
    color: '#666',
    lineHeight: 22,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  statCard: {
    width: (width - 60) / 2,
    padding: 20,
    borderRadius: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
    position: 'relative',
  },
  statCardPrimary: {
    backgroundColor: '#667eea',
  },
  statCardSuccess: {
    backgroundColor: '#4CAF50',
  },
  statCardWarning: {
    backgroundColor: '#FF9800',
  },
  statCardValid: {
    backgroundColor: '#2E7D32',
  },
  statCardInvalid: {
    backgroundColor: '#d32f2f',
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  statStatus: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  statIcon: {
    position: 'absolute',
    top: 15,
    right: 15,
    fontSize: 24,
    opacity: 0.3,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#666',
  },
  validateButton: {
    marginTop: 10,
    marginBottom: 20,
  },
  createButton: {
    marginTop: 20,
  },
  verifyButton: {
    marginTop: 20,
  },
  loadButton: {
    marginTop: 20,
  },
  gradientButton: {
    paddingVertical: 16,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  formCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
    elevation: 8,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  required: {
    color: '#f44336',
  },
  textInput: {
    borderWidth: 2,
    borderColor: '#e1e5e9',
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
    backgroundColor: '#f8f9ff',
    color: '#333',
  },
  textInputError: {
    borderColor: '#f44336',
    backgroundColor: '#fff5f5',
  },
  errorText: {
    color: '#f44336',
    fontSize: 13,
    marginTop: 6,
    fontWeight: '500',
  },
  verificationCard: {
    backgroundColor: '#f0f8ff',
    borderRadius: 20,
    padding: 25,
    marginTop: 25,
    borderWidth: 2,
    borderColor: '#4CAF50',
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
  },
  verificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  verificationTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  verificationBadge: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    fontSize: 10,
    color: 'white',
    fontWeight: 'bold',
  },
  touristInfoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  infoItem: {
    width: '48%',
    marginBottom: 15,
  },
  infoLabel: {
    fontSize: 13,
    color: '#666',
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  infoValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  historyButton: {
    backgroundColor: '#667eea',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignSelf: 'flex-start',
    marginTop: 15,
  },
  historyButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  resultsHeader: {
    backgroundColor: '#e8f4fd',
    borderRadius: 12,
    padding: 15,
    marginVertical: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  resultsCount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1976D2',
  },
  touristsContainer: {
    marginTop: 10,
  },
  touristCard: {
    marginBottom: 15,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  touristCardGradient: {
    padding: 20,
  },
  touristCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  touristId: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  verificationBadgeSmall: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    fontSize: 12,
    color: 'white',
    fontWeight: 'bold',
  },
  touristName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  touristDetails: {
    marginBottom: 15,
  },
  touristInfo: {
    fontSize: 14,
    color: '#555',
    marginBottom: 4,
    fontWeight: '500',
  },
  miniHistoryButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignSelf: 'flex-start',
  },
  miniHistoryButtonText: {
    color: '#333',
    fontSize: 12,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 25,
    width: '100%',
    maxHeight: '85%',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 15,
  },
  modalHeader: {
    padding: 25,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: 'white',
  },
  modalSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 4,
  },
  closeButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 20,
    color: 'white',
    fontWeight: 'bold',
  },
  historyList: {
    padding: 20,
    maxHeight: 400,
  },
  historyItem: {
    marginBottom: 12,
    borderRadius: 15,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  historyItemGradient: {
    padding: 15,
  },
  historyItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  historyType: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  historyTime: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  historyHash: {
    fontSize: 12,
    color: '#888',
    fontFamily: 'monospace',
  },
  noHistoryText: {
    textAlign: 'center',
    color: '#999',
    fontSize: 16,
    fontStyle: 'italic',
    paddingVertical: 40,
  },
});