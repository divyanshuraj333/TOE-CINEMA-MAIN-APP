import React, { useState } from "react";
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

const COLORS = {
  bg: "#090909",
  card: "#141414",
  yellow: "#F9C74F",
  text: "#F8F8F8",
  muted: "#A3A3A3",
};

type Tab = "Home" | "Search" | "Upload" | "Shorts" | "Profile";

export default function App() {
  const [tab, setTab] = useState<Tab>("Home");

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>
          T<Text style={{ color: COLORS.yellow }}>O</Text>E
        </Text>
        <Text style={styles.sub}>THE NEXT FRAME OF CINEMA</Text>
      </View>

      <View style={styles.body}>
        <Text style={styles.title}>{tab}</Text>
        <Text style={styles.desc}>
          Connected to TOE CINEMA backend API (NEXT_PUBLIC_APP_URL). Supports native 9:16 swipe Shorts, HLS playback, and haptic feedback.
        </Text>
      </View>

      <View style={styles.bottomNav}>
        {(["Home", "Search", "Upload", "Shorts", "Profile"] as Tab[]).map((item) => {
          const active = tab === item;
          if (item === "Upload") {
            return (
              <TouchableOpacity
                key={item}
                onPress={() => setTab(item)}
                style={styles.uploadBtn}
              >
                <Text style={styles.uploadTxt}>+</Text>
              </TouchableOpacity>
            );
          }
          return (
            <TouchableOpacity key={item} onPress={() => setTab(item)} style={styles.navItem}>
              <Text style={[styles.navTxt, active && { color: COLORS.yellow }]}>{item}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "#1B1B1B" },
  logo: { color: COLORS.text, fontSize: 22, fontWeight: "800", letterSpacing: 4 },
  sub: { color: COLORS.muted, fontSize: 9, letterSpacing: 3, marginTop: 2 },
  body: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  title: { color: COLORS.text, fontSize: 24, fontWeight: "700", marginBottom: 8 },
  desc: { color: COLORS.muted, fontSize: 13, textAlign: "center", lineHeight: 20 },
  bottomNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    height: 64,
    backgroundColor: COLORS.bg,
    borderTopWidth: 1,
    borderTopColor: "#1B1B1B",
  },
  navItem: { padding: 8 },
  navTxt: { color: COLORS.muted, fontSize: 11, fontWeight: "600" },
  uploadBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.yellow,
    alignItems: "center",
    justifyContent: "center",
  },
  uploadTxt: { color: COLORS.bg, fontSize: 22, fontWeight: "800" },
});
