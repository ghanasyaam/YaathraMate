// App.js - React Native Tourist Verification App
import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  Dimensions
} from 'react-native';
import { BarCodeScanner } from 'expo-barcode-scanner';
import QRCode from 'react-native-qrcode-svg';

const { width } = Dimensions.get('window');
const API_BASE_URL = 'http://your-api-url:3000'; // Replace with your actual API URL

export default function App() {
  const [currentView, setCurrentView] = useState('home'); // home, create, scan, result
  const [hasPermission, setHasPermission] = useState(null);
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Form states
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    email: '',
    nationality: ''
  });
  
  // Result states
  const [touristData, setTouristData] = useState(null);
  const [qrValue, setQrValue] = useState('');

  useEffect(() => {
    getBarCodeScannerPermissions();
  }, []);

  const getBarCodeScannerPermissions = async () => {
    const { status } = await BarCodeScanner.requestPermissionsAsync();
    setHasPermission(status === 'granted');
  };

  const createTouristID = async () => {
    if (!formData.id || !formData.name || !formData.email || !formData.nationality) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/tourist`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (result.success) {
        setTouristData(result.data);
        setQrValue(formData.id);
        setCurrentView('result');
        Alert.alert('Success', 'Tourist ID created and stored on blockchain!');
      } else {
        Alert.alert('Error', result.error || 'Failed to create tourist ID');
      }
    } catch (error) {
      console.error('Create tourist error:', error);
      Alert.alert('Error', 'Network error. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const verifyTouristID = async (touristId) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/tourist/${touristId}`);
      const result = await response.json();

      if (result.success) {
        setTouristData(result.data);
        setCurrentView('result');
        Alert.alert('Verification Successful', result.verificationStatus);
      } else {
        Alert.alert('Verification Failed', result.error || 'Tourist ID not found');
      }
    } catch (error) {
      console.error('Verify tourist error:', error);
      Alert.alert('Error', 'Network error. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleBarCodeScanned = ({ type, data }) => {
    setScanned(true);
    verifyTouristID(data);
  };

  const resetForm = () => {
    setFormData({
      id: '',
      name: '',
      email: '',
      nationality: ''
    });
  };

  const renderHomeScreen = () => (
    <View style={styles.container}>
      <Text style={styles.title}>🌍 Tourist Verification</Text>
      <Text style={styles.subtitle}>Blockchain-Powered Identity System</Text>
      
      <TouchableOpacity 
        style={[styles.button, styles.primaryButton]} 
        onPress={() => setCurrentView('create')}
      >
        <Text style={styles.buttonText}>Create Tourist ID</Text>
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={[styles.button, styles.secondaryButton]} 
        onPress={() => setCurrentView('scan')}
      >
        <Text style={[styles.buttonText, styles.secondaryButtonText]}>Scan QR Code</Text>
      </TouchableOpacity>
    </View>
  );

  const renderCreateScreen = () => (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Create Tourist ID</Text>
      
      <View style={styles.form}>
        <Text style={styles.label}>Tourist ID</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter unique tourist ID"
          value={formData.id}
          onChangeText={(text) => setFormData(prev => ({ ...prev, id: text }))}
        />
        
        <Text style={styles.label}>Full Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter full name"
          value={formData.name}
          onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
        />
        
        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter email address"
          value={formData.email}
          onChangeText={(text) => setFormData(prev => ({ ...prev, email: text }))}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        
        <Text style={styles.label}>Nationality</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter nationality"
          value={formData.nationality}
          onChangeText={(text) => setFormData(prev => ({ ...prev, nationality: text }))}
        />
        
        <TouchableOpacity 
          style={[styles.button, styles.primaryButton]} 
          onPress={createTouristID}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Create & Store on Blockchain</Text>
          )}
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.button, styles.outlineButton]} 
          onPress={() => {
            resetForm();
            setCurrentView('home');
          }}
        >
          <Text style={[styles.buttonText, styles.outlineButtonText]}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderScanScreen = () => {
    if (hasPermission === null) {
      return (
        <View style={styles.container}>
          <Text>Requesting camera permission</Text>
        </View>
      );
    }
    
    if (hasPermission === false) {
      return (
        <View style={styles.container}>
          <Text style={styles.errorText}>No access to camera</Text>
          <TouchableOpacity 
            style={[styles.button, styles.primaryButton]} 
            onPress={() => setCurrentView('home')}
          >
            <Text style={styles.buttonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.scanContainer}>
        <Text style={styles.scanTitle}>Scan Tourist QR Code</Text>
        <BarCodeScanner
          onBarCodeScanned={scanned ? undefined : handleBarCodeScanned}
          style={styles.scanner}
        />
        {scanned && (
          <TouchableOpacity 
            style={[styles.button, styles.primaryButton, styles.scanButton]} 
            onPress={() => setScanned(false)}
          >
            <Text style={styles.buttonText}>Tap to Scan Again</Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity 
          style={[styles.button, styles.outlineButton]} 
          onPress={() => setCurrentView('home')}
        >
          <Text style={[styles.buttonText, styles.outlineButtonText]}>Cancel</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderResultScreen = () => (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>✅ Blockchain Verified</Text>
      
      {touristData && (
        <View style={styles.resultCard}>
          <Text style={styles.resultTitle}>Tourist Information</Text>
          
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>ID:</Text>
            <Text style={styles.resultValue}>{touristData.id}</Text>
          </View>
          
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Name:</Text>
            <Text style={styles.resultValue}>{touristData.name}</Text>
          </View>
          
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Email:</Text>
            <Text style={styles.resultValue}>{touristData.email}</Text>
          </View>
          
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Nationality:</Text>
            <Text style={styles.resultValue}>{touristData.nationality}</Text>
          </View>
          
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Created:</Text>
            <Text style={styles.resultValue}>
              {new Date(touristData.createdAt).toLocaleDateString()}
            </Text>
          </View>
          
          {touristData.verificationCount && (
            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Verifications:</Text>
              <Text style={styles.resultValue}>{touristData.verificationCount}</Text>
            </View>
          )}
        </View>
      )}
      
      {qrValue && (
        <View style={styles.qrContainer}>
          <Text style={styles.qrTitle}>QR Code</Text>
          <QRCode
            value={qrValue}
            size={200}
            color="black"
            backgroundColor="white"
          />
        </View>
      )}
      
      <TouchableOpacity 
        style={[styles.button, styles.primaryButton]} 
        onPress={() => {
          setCurrentView('home');
          setTouristData(null);
          setQrValue('');
          setScanned(false);
        }}
      >
        <Text style={styles.buttonText}>Back to Home</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#2563eb" />
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Processing...</Text>
        </View>
      )}
      
      {currentView === 'home' && renderHomeScreen()}
      {currentView === 'create' && renderCreateScreen()}
      {currentView === 'scan' && renderScanScreen()}
      {currentView === 'result' && renderResultScreen()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#2563eb',
  },
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#1e293b',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    color: '#64748b',
    marginBottom: 40,
  },
  button: {
    padding: 16,
    borderRadius: 12,
    marginVertical: 8,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#2563eb',
  },
  secondaryButton: {
    backgroundColor: '#64748b',
  },
  outlineButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#2563eb',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: '#fff',
  },
  outlineButtonText: {
    color: '#2563eb',
  },
  form: {
    marginTop: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#374151',
  },
  scanContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  scanTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    padding: 20,
  },
  scanner: {
    flex: 1,
  },
  scanButton: {
    margin: 20,
  },
  resultCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginVertical: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  resultTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 16,
    textAlign: 'center',
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  resultLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b',
  },
  resultValue: {
    fontSize: 16,
    color: '#1e293b',
    flex: 1,
    textAlign: 'right',
  },
  qrContainer: {
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginVertical: 20,
  },
  qrTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1e293b',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 18,
    color: '#fff',
    fontWeight: '600',
  },
  errorText: {
    fontSize: 18,
    color: '#ef4444',
    textAlign: 'center',
    marginBottom: 20,
  },
});