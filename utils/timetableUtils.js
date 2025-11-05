// Utility functions for timetable operations

/**
 * Find timetable data for a specific subgroup
 * @param {Object} timetableData - The complete timetable data
 * @param {string} subgroup - The subgroup to find
 * @returns {Array|null} - The timetable array or null if not found
 */
export const getTimetableForSubgroup = (timetableData, subgroup) => {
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

/**
 * Check if a time slot is free (empty course or empty color)
 * @param {Object} slot - The timetable slot object
 * @returns {boolean} - True if the slot is free
 */
export const isSlotFree = (slot) => {
  return !slot.course || slot.course.trim() === '' || slot.color === '';
};

/**
 * Get all time slots from a timetable
 * @param {Array} timetable - The timetable array
 * @returns {Array} - Array of time strings
 */
export const getTimeSlots = (timetable) => {
  const timeSlots = [];
  
  if (timetable && timetable.length > 1) {
    for (let i = 1; i < timetable.length; i++) {
      if (timetable[i][0] && timetable[i][0].course) {
        timeSlots.push(timetable[i][0].course);
      }
    }
  }
  
  return timeSlots;
};

/**
 * Get day names from timetable header
 * @param {Array} timetable - The timetable array
 * @returns {Array} - Array of day names
 */
export const getDayNames = (timetable) => {
  const days = [];
  
  if (timetable && timetable.length > 0 && timetable[0].length > 1) {
    for (let i = 1; i < timetable[0].length; i++) {
      if (timetable[0][i] && timetable[0][i].course) {
        days.push(timetable[0][i].course);
      }
    }
  }
  
  return days;
};

/**
 * Find common free slots among multiple timetables
 * @param {Array} timetables - Array of timetable objects with name and timetable data
 * @returns {Array} - Array of common free slots
 */
export const findCommonFreeSlots = (timetables) => {
  if (!timetables || timetables.length === 0) return [];
  
  const firstTimetable = timetables[0].timetable;
  const days = getDayNames(firstTimetable);
  const timeSlots = getTimeSlots(firstTimetable);
  
  const commonFreeSlots = [];

  // Check each day and time slot
  days.forEach((day, dayIndex) => {
    timeSlots.forEach((time, timeIndex) => {
      let isFreeForAll = true;
      
      // Check if this slot is free for all timetables
      timetables.forEach(({ timetable }) => {
        if (timetable[timeIndex + 1] && timetable[timeIndex + 1][dayIndex + 1]) {
          const slot = timetable[timeIndex + 1][dayIndex + 1];
          if (!isSlotFree(slot)) {
            isFreeForAll = false;
          }
        } else {
          // If slot doesn't exist, consider it as occupied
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

/**
 * Generate meeting suggestions from free slots
 * @param {Array} freeSlots - Array of free time slots
 * @returns {Array} - Array of meeting suggestions
 */
export const generateMeetingSuggestions = (freeSlots) => {
  const suggestions = [];
  
  // Group slots by day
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
    
    // Find consecutive slots for longer meetings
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
            type: 'Extended Meeting',
            priority: consecutiveSlots.length >= 3 ? 'high' : 'medium'
          });
        }
        consecutiveSlots = [slot];
      }
    });
    
    // Add the last group of consecutive slots
    if (consecutiveSlots.length >= 2) {
      suggestions.push({
        day,
        startTime: consecutiveSlots[0].time,
        endTime: consecutiveSlots[consecutiveSlots.length - 1].time,
        duration: `${consecutiveSlots.length} slots`,
        type: 'Extended Meeting',
        priority: consecutiveSlots.length >= 3 ? 'high' : 'medium'
      });
    }
    
    // Add individual slots for quick meetings
    daySlots.forEach(slot => {
      suggestions.push({
        day: slot.day,
        startTime: slot.time,
        endTime: slot.time,
        duration: '1 slot',
        type: 'Quick Meeting',
        priority: 'low'
      });
    });
  });

  // Sort suggestions by priority and limit results
  return suggestions
    .sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    })
    .slice(0, 15);
};

/**
 * Format time for display
 * @param {string} timeString - Raw time string from timetable
 * @returns {string} - Formatted time string
 */
export const formatTime = (timeString) => {
  // Clean up common time format issues
  return timeString
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(\d{1,2}):(\d{2})([ap]m)$/i, '$1:$2 $3')
    .replace(/(\d+):(\d+):([ap]m)/i, '$1:$2 $3');
};