const {onDocumentCreated} = require("firebase-functions/v2/firestore");
const {initializeApp} = require("firebase-admin/app");
const {getFirestore} = require("firebase-admin/firestore");
const {getMessaging} = require("firebase-admin/messaging");
const logger = require("firebase-functions/logger");

initializeApp();

// This function triggers whenever a new document is created in 'pings'.
exports.sendPingNotification = onDocumentCreated(
    "pings/{pingId}",
    async (event) => {
      const snapshot = event.data;
      if (!snapshot) {
        logger.log("No data associated with the event");
        return;
      }
      const pingData = snapshot.data();
      const senderUid = pingData.from;
      const receiverUid = pingData.to;

      logger.log(`New ping from ${senderUid} to ${receiverUid}`);

      const db = getFirestore();
      const receiverDoc = await db.collection("users").doc(receiverUid).get();
      const senderDoc = await db.collection("users").doc(senderUid).get();

      if (!receiverDoc.exists || !senderDoc.exists) {
        logger.log("Sender or receiver not found.");
        return;
      }

      const receiverData = receiverDoc.data();
      const senderData = senderDoc.data();
      const pushToken = receiverData.pushToken;

      if (!pushToken) {
        logger.log("Receiver does not have a push token.");
        return;
      }

      const senderName = senderData.name || senderData.email;
      const notificationBody = `${senderName} is requesting your location.`;

      const message = {
        token: pushToken,
        notification: {
          title: "You've been pinged!",
          body: notificationBody,
        },
        data: {
          type: "ping",
          sender: senderUid,
        },
        android: {
          priority: "high",
        },
      };

      try {
        logger.log("Sending notification to token:", pushToken);
        await getMessaging().send(message);
        logger.log("Notification sent successfully!");
      } catch (error) {
        logger.error("Error sending notification:", error);
      }
    });
