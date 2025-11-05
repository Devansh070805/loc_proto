import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { auth, db } from '../firebaseConfig';
import { doc, getDoc } from 'firebase/firestore';
import timetableData from '../assets/timetable.json';

const TimetableSyncScreen = ({ route, navigation }) => {
  const { groupId, groupName, members: memberIds } = route.params;
  const [members, setMembers] = useState([]);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncResult, setSyncResult] = useState(null);
  const [showResult, setShowResult] = useState(false);

  useEffect(() => {
    fetchMemberDetails();
  }, [memberIds]);

  const fetchMemberDetails = async () => {
    setLoading(true);
    const memberDetails = [];
    for (const uid of memberIds) {
      try {
        const userDocRef = doc(db, 'users', uid);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
          const userData = userDocSnap.data();
          memberDetails.push({
            id: userDocSnap.id,
            ...userData,
          });
        }
      } catch (error) {
        console.error("Error fetching member:", error);
      }
    }
    setMembers(memberDetails);
    setLoading(false);
  };

  const toggleMemberSelection = (memberId) => {
    setSelectedMembers(prev => {
      if (prev.includes(memberId)) {
        return prev.filter(id => id !== memberId);
      } else {
        return [...prev, memberId];
      }
    });
  };

  const getTimetableForSubgroup = (subgroup) => {
    let foundTimetable = null;
    Object.keys(timetableData).forEach(department => {
      Object.keys(timetableData[department]).forEach(section => {
        if (section === subgroup) {
          foundTimetable = timetableData[department][section];
        }
      });
    });
    return foundTimetable;
  };

  const findCommonFreeSlots = () => {
    if (selectedMembers.length === 0) {
      Alert.alert("Error", "Please select at least one member to sync with");
      return;
    }

    const timetables = [];
    
    // Add current user's timetable
    const currentUserMember = members.find(m => m.id === auth.currentUser.uid);
    if (currentUserMember) {
      const currentUserTimetable = getTimetableForSubgroup(currentUserMember.subgroup);
      if (currentUserTimetable) {
        timetables.push({
          name: currentUserMember.name,
          timetable: currentUserTimetable
        });
      }
    }

    // Add selected members' timetables
    selectedMembers.forEach(memberId => {
      const member = members.find(m => m.id === memberId);
      if (member && member.subgroup) {
        const memberTimetable = getTimetableForSubgroup(member.subgroup);
        if (memberTimetable) {
          timetables.push({
            name: member.name,
            timetable: memberTimetable
          });
        }
      }
    });

    if (timetables.length < 2) {
      Alert.alert("Error", "Could not find timetables for selected members");
      return;
    }

    const freeSlots = calculateCommonFreeSlots(timetables);
    const meetingSuggestions = generateMeetingSuggestions(freeSlots);
    
    setSyncResult({
      members: timetables.map(t => t.name),
      freeSlots,
      meetingSuggestions
    });
    setShowResult(true);
  };

  const calculateCommonFreeSlots = (timetables) => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const timeSlots = [];
    
    // Get time slots from the first timetable (assuming all have same structure)
    if (timetables[0] && timetables[0].timetable.length > 1) {
      for (let i = 1; i < timetables[0].timetable.length; i++) {
        if (timetables[0].timetable[i][0] && timetables[0].timetable[i][0].course) {
          timeSlots.push(timetables[0].timetable[i][0].course);
        }
      }
    }

    const commonFreeSlots = [];

    // Check each day and time slot
    days.forEach((day, dayIndex) => {
      timeSlots.forEach((time, timeIndex) => {
        let isFreeForAll = true;
        
        // Check if this slot is free for all selected timetables
        // A slot is free if color === 'success' for ALL members
        timetables.forEach(({ timetable }) => {
          if (timetable[timeIndex + 1] && timetable[timeIndex + 1][dayIndex + 1]) {
            const slot = timetable[timeIndex + 1][dayIndex + 1];
            // Check if the slot color is 'success' (indicating free time)
            if (slot.color !== 'success') {
              isFreeForAll = false;
            }
          } else {
            // If slot doesn't exist, consider as not free
            isFreeForAll = false;
          }
        });

        if (isFreeForAll) {
          commonFreeSlots.push({
            day,
            time,
            dayIndex,
            timeIndex
          });
        }
      });
    });

    return commonFreeSlots;
  };

  const generateMeetingSuggestions = (freeSlots) => {
    const suggestions = [];
    
    // Group consecutive free slots
    const groupedSlots = {};
    freeSlots.forEach(slot => {
      if (!groupedSlots[slot.day]) {
        groupedSlots[slot.day] = [];
      }
      groupedSlots[slot.day].push(slot);
    });

    // Generate suggestions for each day
    Object.keys(groupedSlots).forEach(day => {
      const daySlots = groupedSlots[day].sort((a, b) => a.timeIndex - b.timeIndex);
      
      // Find consecutive slots (good for longer meetings)
      let consecutiveSlots = [];
      daySlots.forEach((slot, index) => {
        if (index === 0 || slot.timeIndex === daySlots[index - 1].timeIndex + 1) {
          consecutiveSlots.push(slot);
        } else {
          if (consecutiveSlots.length >= 2) {
            suggestions.push({
              day,
              startTime: consecutiveSlots[0].time,
              endTime: consecutiveSlots[consecutiveSlots.length - 1].time,
              duration: `${consecutiveSlots.length} slots`,
              type: 'Long Meeting'
            });
          }
          consecutiveSlots = [slot];
        }
      });
      
      // Add the last group
      if (consecutiveSlots.length >= 2) {
        suggestions.push({
          day,
          startTime: consecutiveSlots[0].time,
          endTime: consecutiveSlots[consecutiveSlots.length - 1].time,
          duration: `${consecutiveSlots.length} slots`,
          type: 'Long Meeting'
        });
      }
      
      // Add individual slots for quick meetings
      daySlots.forEach(slot => {
        suggestions.push({
          day: slot.day,
          startTime: slot.time,
          endTime: slot.time,
          duration: '1 slot',
          type: 'Quick Meeting'
        });
      });
    });

    return suggestions.slice(0, 10); // Limit to top 10 suggestions
  };

  const renderMemberItem = ({ item }) => (
    <TouchableOpacity
      style={[
        styles.memberItem,
        selectedMembers.includes(item.id) && styles.selectedMemberItem
      ]}
      onPress={() => toggleMemberSelection(item.id)}
    >
      <View style={styles.memberInfo}>
        <Text style={styles.memberName}>{item.name}</Text>
        <Text style={styles.memberSubgroup}>Subgroup: {item.subgroup}</Text>
      </View>
      <View style={styles.checkbox}>
        {selectedMembers.includes(item.id) && (
          <Ionicons name="checkmark" size={20} color="#4CAF50" />
        )}
      </View>
    </TouchableOpacity>
  );

  const renderSuggestionItem = ({ item }) => (
    <View style={styles.suggestionItem}>
      <View style={styles.suggestionHeader}>
        <Text style={styles.suggestionDay}>{item.day}</Text>
        <Text style={styles.suggestionType}>{item.type}</Text>
      </View>
      <Text style={styles.suggestionTime}>
        {item.startTime} {item.endTime !== item.startTime && `- ${item.endTime}`}
      </Text>
      <Text style={styles.suggestionDuration}>{item.duration}</Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0066cc" />
        <Text style={styles.loadingText}>Loading Members...</Text>
      </View>
    );
  }

  if (showResult && syncResult) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setShowResult(false)}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.title}>Meeting Suggestions</Text>
        </View>
        
        <View style={styles.syncInfo}>
          <Text style={styles.syncInfoTitle}>Synced with:</Text>
          <Text style={styles.syncInfoMembers}>{syncResult.members.join(', ')}</Text>
        </View>

        <Text style={styles.sectionTitle}>
          Found {syncResult.freeSlots.length} common free slots
        </Text>

        <FlatList
          data={syncResult.meetingSuggestions}
          keyExtractor={(item, index) => index.toString()}
          renderItem={renderSuggestionItem}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No common free time found</Text>
          }
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sync Timetables - {groupName}</Text>
      <Text style={styles.subtitle}>
        Select members to find common free time for meetings
      </Text>

      <FlatList
        data={members.filter(m => m.id !== auth.currentUser.uid)}
        keyExtractor={(item) => item.id}
        renderItem={renderMemberItem}
        style={styles.membersList}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No other members in this group</Text>
        }
      />

      <TouchableOpacity
        style={[
          styles.syncButton,
          selectedMembers.length === 0 && styles.disabledButton
        ]}
        onPress={findCommonFreeSlots}
        disabled={selectedMembers.length === 0}
      >
        <Ionicons name="sync" size={20} color="white" />
        <Text style={styles.syncButtonText}>
          Find Common Free Time ({selectedMembers.length} selected)
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 15,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
    color: '#333',
    flex: 1,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  membersList: {
    flex: 1,
    marginBottom: 20,
  },
  memberItem: {
    backgroundColor: 'white',
    padding: 15,
    marginVertical: 5,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 1,
  },
  selectedMemberItem: {
    backgroundColor: '#e8f5e8',
    borderColor: '#4CAF50',
    borderWidth: 2,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  memberSubgroup: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#ddd',
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncButton: {
    backgroundColor: '#4CAF50',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderRadius: 10,
    elevation: 2,
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  syncButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  syncInfo: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  syncInfoTitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  syncInfoMembers: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  suggestionItem: {
    backgroundColor: 'white',
    padding: 15,
    marginVertical: 5,
    borderRadius: 10,
    elevation: 1,
  },
  suggestionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  suggestionDay: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  suggestionType: {
    fontSize: 12,
    color: '#666',
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  suggestionTime: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '600',
    marginBottom: 2,
  },
  suggestionDuration: {
    fontSize: 12,
    color: '#666',
  },
  emptyText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 16,
    marginTop: 20,
  },
});

export default TimetableSyncScreen;