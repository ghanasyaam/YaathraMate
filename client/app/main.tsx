import React, { useState, useEffect } from "react";
// import WebBackground from "./Webackground";
import { Stack } from "expo-router";

import {
  View,
  Image,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  useWindowDimensions,
  PermissionsAndroid,
  Platform,
} from "react-native";
import Geolocation from "react-native-geolocation-service";

// Dummy data & AI moderation imports
import {
  dummyData,
  CommunityReport,
  Suggestion,
  SafetyAlert,
  FairPrice,
} from "./dummyData";
import {
  initializeGenkit,
  moderateAndExtract,
  detectSimilarity,
} from "./genkit";

// ===== Initialize Genkit AI =====
initializeGenkit({ aiModel: "gemini" });

// Utility: Convert ISO timestamp → "time ago"
const timeAgo = (timestamp: string): string => {
  const diff = Date.now() - new Date(timestamp).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
};

// ===== Permission Helper =====
async function requestLocationPermission() {
  if (Platform.OS === "android") {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: "Location Permission",
          message: "We need access to your location to show nearby services.",
          buttonNeutral: "Ask Me Later",
          buttonNegative: "Cancel",
          buttonPositive: "OK",
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.warn(err);
      return false;
    }
  } else {
    return true; // iOS will ask automatically using Info.plist keys
  }
}

// ===== Main App =====
const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"reports" | "submit" | "ai">(
    "reports"
  );
  const [suggestionTab, setSuggestionTab] = useState<"view" | "post">("view");
  const [searchQuery, setSearchQuery] = useState("");
  const [reports, setReports] = useState<CommunityReport[]>(
    dummyData.communityWatch.reports
  );
  const [newReport, setNewReport] = useState("");
  const [newReportLocation, setNewReportLocation] = useState("");
  const [newReportCity, setNewReportCity] = useState("");
  const [newReportCountry, setNewReportCountry] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>(
    dummyData.communitySuggestions
  );
  const [newSuggestionTitle, setNewSuggestionTitle] = useState("");
  const [newSuggestionDesc, setNewSuggestionDesc] = useState("");
  const [newSuggestionCategory, setNewSuggestionCategory] = useState("");
  const [userCity, setUserCity] = useState(""); // manual or auto
  const { width } = useWindowDimensions();
  const isWide = width > 768;



    //   Fetching backend data

    const fetchfairPrice = async() =>{
        try{
            const response = await fetch("http://localhost:5000/api/prices",)
        }catch(err){
            console.log(err);
        }
    }

  // ===== Auto Location Fetcher =====
  const fetchLocation = async () => {
    const hasPermission = await requestLocationPermission();
    if (!hasPermission) {
      console.warn("Location permission denied");
      return;
    }

    Geolocation.getCurrentPosition(
      async (position) => {
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${position.coords.latitude}&lon=${position.coords.longitude}`
          );
          const data = await res.json();
          const cityName =
            data.address.city ||
            data.address.town ||
            data.address.village ||
            data.address.state ||
            "Unknown";
          setUserCity(cityName);
        } catch (err) {
          console.error("Error fetching city:", err);
        }
      },
      (error) => {
        console.error("Geolocation error:", error);
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 }
    );
  };

  // Run auto-location every 10 minutes
  useEffect(() => {
    fetchLocation(); // initial
    const interval = setInterval(fetchLocation, 600000); // 10 min
    return () => clearInterval(interval);
  }, []);

  // ===== Location Filters =====
  const locationReports = reports
    .filter((r) => !userCity || r.city.toLowerCase() === userCity.toLowerCase())
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

  const locationAlerts = dummyData.safetyAlerts.filter(
    (a) =>
      !userCity ||
      a.location.toLowerCase() === userCity.toLowerCase() ||
      a.description.toLowerCase().includes(userCity.toLowerCase())
  );

  const locationSuggestions = suggestions.filter(
    (s) =>
      !userCity ||
      s.description.toLowerCase()
  );

  const locationFairPrices = dummyData.fairPriceChecker
    .filter((item) => {
      const matchCity = item.location
        ? item.location.toLowerCase().includes(userCity.toLowerCase())
        : true;
      const matchQuery = searchQuery
        ? item.item.toLowerCase().includes(searchQuery.toLowerCase())
        : true;
      return matchCity && matchQuery;
    })
    .sort((a, b) => a.fairPrice - b.fairPrice);

  // ===== Submit new report =====
  const handleSubmitReport = async () => {
    if (!newReport.trim()) return;

    try {
      const processed = await moderateAndExtract(newReport);
      if (!processed.isSafe) {
        alert("Report contains offensive/irrelevant content and was removed.");
        setNewReport("");
        return;
      }

      const extractedContent = processed.extractedContent || newReport;

      const reportObj: CommunityReport = {
        id: Date.now(),
        report: extractedContent,
        location: newReportLocation || "User submitted",
        city: newReportCity || "Unknown",
        country: newReportCountry || "Unknown",
        timestamp: new Date().toISOString(),
        category: "General",
      };

      let similarCount = 0;
      for (const r of reports) {
        if (r.location.toLowerCase() === reportObj.location.toLowerCase()) {
          const similarity = await detectSimilarity(reportObj.report, r.report);
          if (similarity > 0.8) similarCount++;
        }
      }

      setReports([...reports, reportObj]);
      setNewReport("");
      setNewReportLocation("");
      setNewReportCity("");
      setNewReportCountry("");
      setActiveTab("reports");

      if (similarCount >= 3) {
        const existingAlert = dummyData.safetyAlerts.find(
          (alert) =>
            alert.title.toLowerCase() === reportObj.report.toLowerCase() &&
            alert.location.toLowerCase() === reportObj.location.toLowerCase()
        );
        if (existingAlert) {
          existingAlert.level = "High";
          existingAlert.timestamp = new Date().toISOString();
        } else {
          dummyData.safetyAlerts.push({
            id: Date.now(),
            title: reportObj.report,
            location: reportObj.location,
            description: `Multiple similar reports received at this location (${reportObj.city}).`,
            level: "Moderate",
            scamType: "Reported by Community",
            category: "Safety",
            timestamp: new Date().toISOString(),
          });
        }
      }
    } catch (err) {
      console.error("Error submitting report:", err);
      alert("Failed to submit report. Try again later.");
    }
  };

  // ===== Submit new suggestion =====
  const handleSubmitSuggestion = () => {
    if (!newSuggestionTitle.trim() || !newSuggestionDesc.trim()) return;

    const suggestionObj: Suggestion = {
      id: Date.now(),
      title: newSuggestionTitle,
      description: newSuggestionDesc,
      category: newSuggestionCategory || "General",
      upvotes: 0,
    };
    setSuggestions([suggestionObj, ...suggestions]);
    setNewSuggestionTitle("");
    setNewSuggestionDesc("");
    setNewSuggestionCategory("");
  };

  return (
    <ScrollView style={styles.container}>
     
      {/* Header */}
      <View style={styles.header}>
        
      </View>

      <View style={[styles.grid, isWide && styles.gridWide]}>
         {/* QR Code Section */}
      <View style={[styles.card]}>
        <Text style={styles.title}>Traveler ID</Text>
        <Image source={{ uri: dummyData.user.qrCode }} style={styles.qr} />
        <Text style={styles.center}>Nationality: {dummyData.user.nationality}</Text>
        <Text style={styles.center}>ID: {dummyData.user.idNumber}</Text>
      </View>

        {/* User Location */}
        <View style={[styles.card, isWide && styles.cardWide]}>
          <View style={styles.cardHeader}>
            <Text style={styles.locationIcon}>📍</Text>
            <Text style={styles.title}>Your Location</Text>
          </View>
          <View style={styles.row}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Enter city..."
              placeholderTextColor="#999"
              value={userCity}
              onChangeText={setUserCity}
            />
            <TouchableOpacity style={styles.autoButton} onPress={fetchLocation}>
              <Text style={styles.autoButtonText}>🎯</Text>
            </TouchableOpacity>
          </View>
        </View>
        {/* Safety Alerts */}
        <View style={[styles.card, isWide && styles.cardWide]}>
          <View style={styles.cardHeader}>
            <Text style={styles.locationIcon}>🛡</Text>
            <Text style={styles.title}>Safety Alerts</Text>
          </View>
          {locationAlerts.length === 0 ? (
            <Text style={styles.noDataText}>No alerts for your location.</Text>
          ) : (
            locationAlerts.map((alert: SafetyAlert) => (
              <View key={alert.id} style={styles.alertItem}>
                <View style={styles.alertHeader}>
                  <Text style={styles.alertIcon}>⚠</Text>
                  <Text style={styles.alertTitle}>{alert.title}</Text>
                  <View
                    style={[
                      styles.alertLevel,
                      alert.level === "High"
                        ? styles.alertLevelHigh
                        : alert.level === "Moderate"
                        ? styles.alertLevelMod
                        : styles.alertLevelLow,
                    ]}
                  >
                    <Text style={styles.alertLevelText}>
                      {alert.level.toLowerCase()}
                    </Text>
                  </View>
                </View>
                <Text style={styles.alertLocation}>{alert.location}</Text>
                <Text style={styles.alertDescription}>{alert.description}</Text>
                <Text style={styles.alertTime}>{timeAgo(alert.timestamp)}</Text>
              </View>
            ))
          )}
        </View>

        {/* Fair Price Checker */}
        <View style={[styles.card]}>
          <View style={styles.cardHeader}>
            <Text style={styles.locationIcon}>💰</Text>
            <Text style={styles.title}>Fair Price Checker</Text>
          </View>
          <TextInput
            style={styles.input}
            placeholder="Search items..."
            placeholderTextColor="#999"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {locationFairPrices.length === 0 ? (
            <Text style={styles.noDataText}>No items found.</Text>
          ) : (
            locationFairPrices.map((item: FairPrice) => (
              <View key={item.id} style={styles.itemBox}>
                <Text style={styles.itemText}>
                  {item.item}: ₹{item.fairPrice}
                </Text>
                <Text style={styles.itemSubtext}>
                  Category: {item.category}
                </Text>
                <Text style={styles.itemSubtext}>
                  Location: {item.location}, {item.city}
                </Text>
              </View>
            ))
          )}
        </View>

        {/* Community Suggestions */}
        <View style={[styles.card, isWide && styles.cardWide]}>
          <View style={styles.cardHeader}>
            <Text style={styles.locationIcon}>💡</Text>
            <Text style={styles.title}>Community Suggestions</Text>
          </View>
          <View style={styles.tabRow}>
            <TouchableOpacity onPress={() => setSuggestionTab("view")}>
              <Text
                style={[
                  styles.tab,
                  suggestionTab === "view" && styles.activeTab,
                ]}
              >
                View
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setSuggestionTab("post")}>
              <Text
                style={[
                  styles.tab,
                  suggestionTab === "post" && styles.activeTab,
                ]}
              >
                Post
              </Text>
            </TouchableOpacity>
          </View>
          {suggestionTab === "view" ? (
            locationSuggestions.length === 0 ? (
              <Text style={styles.noDataText}>No suggestions here.</Text>
            ) : (
              locationSuggestions.map((s) => (
                <View key={s.id} style={styles.itemBox}>
                  <Text style={styles.itemTitle}>{s.title}</Text>
                  <Text style={styles.itemText}>{s.description}</Text>
                  <Text style={styles.itemSubtext}>Category: {s.category}</Text>
                </View>
              ))
            )
          ) : (
            <View>
              <TextInput
                style={styles.input}
                placeholder="Title..."
                placeholderTextColor="#999"
                value={newSuggestionTitle}
                onChangeText={setNewSuggestionTitle}
              />
              <TextInput
                style={styles.input}
                placeholder="Description..."
                placeholderTextColor="#999"
                value={newSuggestionDesc}
                onChangeText={setNewSuggestionDesc}
              />
              <TextInput
                style={styles.input}
                placeholder="Category..."
                placeholderTextColor="#999"
                value={newSuggestionCategory}
                onChangeText={setNewSuggestionCategory}
              />
              <TouchableOpacity
                style={styles.submitButton}
                onPress={handleSubmitSuggestion}
              >
                <Text style={styles.submitButtonText}>Submit Suggestion</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Community Watch */}
        <View style={[styles.card, isWide && styles.cardWide]}>
          <View style={styles.cardHeader}>
            <Text style={styles.locationIcon}>👥</Text>
            <Text style={styles.title}>Community Watch</Text>
          </View>
          <View style={styles.tabRow}>
            <TouchableOpacity onPress={() => setActiveTab("reports")}>
              <Text
                style={[styles.tab, activeTab === "reports" && styles.activeTab]}
              >
                Reports
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setActiveTab("submit")}>
              <Text
                style={[styles.tab, activeTab === "submit" && styles.activeTab]}
              >
                Submit
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setActiveTab("ai")}>
              <Text
                style={[styles.tab, activeTab === "ai" && styles.activeTab]}
              >
                AI Analysis
              </Text>
            </TouchableOpacity>
          </View>
          {activeTab === "reports" ? (
            locationReports.map((r) => (
              <View key={r.id} style={styles.itemBox}>
                <Text style={styles.itemText}>
                  • {r.report} ({r.location} – {r.city}, {r.country})
                </Text>
                <Text style={styles.itemSubtext}>
                  Category: {r.category}
                </Text>
                <Text style={styles.itemSubtext}>
                  Posted: {timeAgo(r.timestamp)}
                </Text>
              </View>
            ))
          ) : activeTab === "submit" ? (
            <View>
              <TextInput
                style={styles.input}
                placeholder="Enter your report..."
                placeholderTextColor="#999"
                value={newReport}
                onChangeText={setNewReport}
              />
              <TextInput
                style={styles.input}
                placeholder="Enter location..."
                placeholderTextColor="#999"
                value={newReportLocation}
                onChangeText={setNewReportLocation}
              />
              <TextInput
                style={styles.input}
                placeholder="Enter city..."
                placeholderTextColor="#999"
                value={newReportCity}
                onChangeText={setNewReportCity}
              />
              <TextInput
                style={styles.input}
                placeholder="Enter country..."
                placeholderTextColor="#999"
                value={newReportCountry}
                onChangeText={setNewReportCountry}
              />
              <TouchableOpacity
                style={styles.submitButton}
                onPress={handleSubmitReport}
              >
                <Text style={styles.submitButtonText}>Submit Report</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.itemBox}>
              <Text style={styles.itemText}>
                {dummyData.communityWatch.aiAnalysis.summary}
              </Text>
              <Text style={styles.itemSubtext}>
                Risk Level: {dummyData.communityWatch.aiAnalysis.riskLevel}
              </Text>
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
};

export default App;

// ===== Styles =====
// TEMPLATE 1: CYBERPUNK NEON
const styles = StyleSheet.create({
  container: { 
    flex: 1,
    backgroundImage:"linear-gradient(136deg,blue,darkblue)", // Very light grey-white
    paddingHorizontal: 12,
    paddingTop: 16
  },

  header: { 
    alignItems: "center",
    marginBottom: 10,
    marginTop: 0
  },

  appTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: "aliceblue", // Bold navy for a classy adventure look
    
    
    letterSpacing: 2,
    
  },

  qr: { 
    width: 120, 
    height: 120,
    marginVertical: 10, 
    alignSelf: "center",
    
    borderWidth: 2,
    borderColor: "white",
    
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5
  },

  center: {
    color: "#4B5563", 
    textAlign: "center",
    fontWeight: "400",
    fontSize: 15,
    marginBottom: 4
  },

  appSubtitle: { 
    fontSize: 18, 
    color: "#FF6B35", // Highlighted subtitle
    fontWeight: "600",
    textTransform: "uppercase",
    marginBottom: 10
  },

  grid: { flexDirection: "column" },

  gridWide: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between"
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB", // Light border
    padding: 20,
    marginVertical: 8,
    marginHorizontal: 4,
    borderRadius: 18,
    flexGrow: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 4
  },

  cardWide: { width: "48%" },

  cardHeader: { 
    flexDirection: "row", 
    alignItems: "center",
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB"
  },

  locationIcon: { 
    fontSize: 18, 
    marginRight: 10,
    color: "#FF6B35"
  },

  title: { 
    fontSize: 20, 
    fontWeight: "800", 
    color: "#0D3B66",
    textAlign: "center",
    letterSpacing: 1
  },

  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 12,
    backgroundColor: "#F3F4F6",
    color: "#111827",
    fontSize: 15,
    fontWeight: "400"
  },

  row: { flexDirection: "row", alignItems: "center" },

  autoButton: {
    marginLeft: 10,
    paddingVertical: 12,
    paddingHorizontal: 18,
    backgroundColor: "#FF6B35",
    borderRadius: 10,
    shadowColor: "#FF6B35",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 4
  },

  autoButtonText: { 
    color: "#FFFFFF", 
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center"
  },

  submitButton: {
    backgroundColor: "#0D3B66",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
    marginTop: 8
  },

  submitButtonText: { 
    color: "#FFFFFF", 
    fontSize: 16, 
    fontWeight: "800",
    letterSpacing: 1.5
  },

  tabRow: { 
    flexDirection: "row", 
    marginBottom: 12,
    justifyContent: "center"
  },

  tab: { 
    marginHorizontal: 12, 
    fontSize: 15, 
    color: "#9CA3AF",
    fontWeight: "500",
    paddingVertical: 8
  },

  activeTab: { 
    fontWeight: "800", 
    color: "#FF6B35",
    borderBottomWidth: 2,
    borderBottomColor: "#FF6B35"
  },

  noDataText: { 
    color: "#6B7280", 
    fontStyle: "italic",
    fontSize: 15,
    textAlign: "center",
    marginVertical: 20,
    fontWeight: "300"
  },

  itemBox: { marginBottom: 10, padding: 6 },

  itemText: { fontSize: 15, color: "#1F2937", fontWeight: "300" },

  itemTitle: { 
    fontSize: 18, 
    fontWeight: "600", 
    color: "#0D3B66",
    marginBottom: 4
  },

  itemSubtext: { fontSize: 13, color: "#6B7280", fontWeight: "400" },

  alertItem: {
    marginBottom: 10,
    padding: 18,
    backgroundColor: "#FFF7ED",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#FFDAB9",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3
  },

  alertHeader: { flexDirection: "row", alignItems: "center", marginBottom: 8 },

  alertIcon: { marginRight: 10, fontSize: 20, color: "#FF6B35" },

  alertTitle: { fontSize: 18, fontWeight: "700", color: "#0D3B66", flex: 1 },

  alertLevel: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1
  },

  alertLevelHigh: { backgroundColor: "#F87171", borderColor: "#B91C1C" },
  alertLevelMod: { backgroundColor: "#FBBF24", borderColor: "#92400E" },
  alertLevelLow: { backgroundColor: "#D1FAE5", borderColor: "#065F46" },

  alertLevelText: { fontSize: 12, fontWeight: "700" },
  alertLevelTextHigh: { color: "#7F1D1D" },
  alertLevelTextMod: { color: "#78350F" },
  alertLevelTextLow: { color: "#064E3B" },

  alertLocation: { color: "#374151", marginTop: 8, fontSize: 13 },
  alertDescription: { color: "#1F2937", marginTop: 6, fontSize: 14, lineHeight: 20 },
  alertTime: { color: "#FF6B35", marginTop: 10, fontSize: 12, fontWeight: "500" }
});