// TimetableScreen.js
import { doc, getDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import timetableData from "../assets/timetable.json";
import { auth, db } from "../firebaseConfig";

export default function TimetableScreen() {
  const [subgroup, setSubgroup] = useState(null);
  const [table, setTable] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      const user = auth.currentUser;
      if (!user) return;

      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) return;

      const sg = userSnap.data()?.subgroup?.trim();
      setSubgroup(sg);

      // Search subgroup across all department groups
      let found = null;
      for (const dept of Object.values(timetableData)) {
        if (dept[sg]) {
          found = dept[sg];
          break;
        }
      }

      setTable(found);
      setLoading(false);
    };

    loadData();
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!table) {
    return (
      <View style={styles.center}>
        <Text style={{ fontSize: 16 }}>No timetable found for subgroup: {subgroup}</Text>
      </View>
    );
  }

  const header = table[0];        // Header row (Timings, Mon, Tue, ...)
  const rows = table.slice(1);    // Remaining time slots

  return (
    <ScrollView horizontal style={styles.container}>
      <View>
        {/* HEADER ROW */}
        <View style={styles.row}>
          {header.map((cell, i) => (
            <View key={i} style={[styles.cell, styles.headerCell]}>
              <Text style={styles.headerText}>{cell.course || ""}</Text>
            </View>
          ))}
        </View>

        {/* BODY ROWS */}
        <ScrollView style={{ maxHeight: "90%" }}>
          {rows.map((row, rIndex) => (
            <View key={rIndex} style={styles.row}>
              {row.map((cell, cIndex) => (
                <View
                  key={cIndex}
                  style={[
                    styles.cell,
                    { backgroundColor: colorMap[cell.color] || "#f4f4f4" },
                  ]}
                >
                  <Text style={styles.cellText}>{cell.course || ""}</Text>
                </View>
              ))}
            </View>
          ))}
        </ScrollView>
      </View>
    </ScrollView>
  );
}

// Color palette based on `color` field
const colorMap = {
  dark: "#E5E7EB",
  danger: "#FECACA",
  primary: "#BFDBFE",
  success: "#D1FAE5",
  "": "#FFFFFF"
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    padding: 8,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  row: {
    flexDirection: "row",
  },
  cell: {
    borderWidth: 1,
    borderColor: "#DDD",
    paddingVertical: 10,
    paddingHorizontal: 6,
    width: 120,
    alignItems: "center",
    justifyContent: "center",
  },
  headerCell: {
    backgroundColor: "#111827",
  },
  headerText: {
    color: "#fff",
    fontWeight: "700",
  },
  cellText: {
    textAlign: "center",
    fontSize: 12,
    fontWeight: "500",
  },
});