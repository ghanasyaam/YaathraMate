import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  useWindowDimensions,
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

  // ===== Auto Location Fetcher =====
  const fetchLocation = () => {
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
        console.error(error);
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 10000 }
    );
  };

  // Run auto-location every 10 minutes
  useEffect(() => {
    fetchLocation(); // initial
    const interval = setInterval(fetchLocation, 60000); // 10 min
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
      s.description.toLowerCase().includes(userCity.toLowerCase()) ||
      s.category.toLowerCase().includes(userCity.toLowerCase())
  );

  const locationFairPrices = dummyData.fairPriceChecker
    .filter((item) => {
      const matchCity = item.location
        ? item.location.toLowerCase().includes( userCity.toLowerCase())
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
        <Text style={styles.appTitle}>YathraMate</Text>
        <Text style={styles.appSubtitle}>Your premium travel companion</Text>
      </View>

      <View style={[styles.grid, isWide && styles.gridWide]}>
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
            <TouchableOpacity
              style={styles.autoButton}
              onPress={fetchLocation}
            >
              <Text style={styles.autoButtonText}>🎯</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Safety Alerts */}
        <View style={[styles.card, isWide && styles.cardWide]}>
          <View style={styles.cardHeader}>
            <Text style={styles.locationIcon}>🛡️</Text>
            <Text style={styles.title}>Safety Alerts</Text>
          </View>
          {locationAlerts.length === 0 ? (
            <Text style={styles.noDataText}>No alerts for your location.</Text>
          ) : (
            locationAlerts.map((alert: SafetyAlert) => (
              <View key={alert.id} style={styles.alertItem}>
                <View style={styles.alertHeader}>
                  <Text style={styles.alertIcon}>⚠️</Text>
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
        <View style={[styles.card, isWide && styles.cardWide]}>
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
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#1a1a1a", padding: 10 },
  header: { alignItems: "center", marginBottom: 30, marginTop: 20 },
  appTitle: {
    fontSize: 64,
    fontWeight: "bold",
    color: "#4A9EFF",
    marginBottom: 5,
  },
  appSubtitle: { fontSize: 16, color: "#999" },
  grid: { flexDirection: "column" },
  gridWide: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  card: {
    backgroundColor: "#2a2a2a",
    padding: 20,
    marginVertical: 8,
    marginHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#3a3a3a",
    flexGrow: 1,
  },
  cardWide: { width: "48%" },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 15 },
  locationIcon: { fontSize: 16, marginRight: 8 },
  title: { fontSize: 18, fontWeight: "bold", color: "#ffffff" },
  input: {
    borderWidth: 1,
    borderColor: "#555",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    backgroundColor: "#333",
    color: "#fff",
    fontSize: 16,
  },
  row: { flexDirection: "row", alignItems: "center" },
  autoButton: {
    marginLeft: 8,
    padding: 12,
    backgroundColor: "#4A9EFF",
    borderRadius: 8,
  },
  autoButtonText: { color: "#fff", fontSize: 18 },
  submitButton: {
    backgroundColor: "#4A9EFF",
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  submitButtonText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  tabRow: { flexDirection: "row", marginBottom: 10 },
  tab: { marginRight: 16, fontSize: 16, color: "#aaa" },
  activeTab: { fontWeight: "bold", color: "#4A9EFF" },
  noDataText: { color: "#777", fontStyle: "italic" },
  itemBox: { marginBottom: 12 },
  itemText: { fontSize: 16, color: "#fff" },
  itemTitle: { fontSize: 18, fontWeight: "bold", color: "#fff" },
  itemSubtext: { fontSize: 14, color: "#aaa" },
  alertItem: {
    marginBottom: 12,
    padding: 12,
    backgroundColor: "#333",
    borderRadius: 8,
  },
  alertHeader: { flexDirection: "row", alignItems: "center" },
  alertIcon: { marginRight: 6 },
  alertTitle: { fontSize: 16, fontWeight: "bold", color: "#fff", flex: 1 },
  alertLevel: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  alertLevelHigh: { backgroundColor: "red" },
  alertLevelMod: { backgroundColor: "orange" },
  alertLevelLow: { backgroundColor: "green" },
  alertLevelText: { color: "#fff", fontSize: 12, textTransform: "capitalize" },
  alertLocation: { color: "#bbb", marginTop: 4 },
  alertDescription: { color: "#ddd", marginTop: 4 },
  alertTime: { color: "#888", marginTop: 4, fontSize: 12 },
});

