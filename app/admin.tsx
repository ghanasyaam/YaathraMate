import { View, Text, Button } from "react-native";
import { router } from "expo-router";

export default function AdminPage() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text>Admin Page</Text>
      <Button title="Go Back to Main" onPress={() => router.replace("/main")} />
    </View>
  );
}
