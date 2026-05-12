import React, { useState } from "react";
import {
  View,
  Image,
  Text,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  Dimensions,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { predictPlastic } from "../../services/api";
import { saveToHistory } from "../../services/storage";

const { width } = Dimensions.get("window");
const COLORS = {
  primary: "#059669",
  primaryLight: "#d1fae5",
  primaryDark: "#047857",
  background: "#f8fafc",
  card: "#ffffff",
  text: "#1e293b",
  textSecondary: "#64748b",
  border: "#e2e8f0",
  error: "#ef4444",
  white: "#ffffff",
};

const plasticColors = {
  PET: "#3b82f6",
  HDPE: "#10b981",
  PVC: "#f59e0b",
  LDPE: "#8b5cf6",
  PP: "#ef4444",
  PS: "#ec4899",
  OTHER: "#6b7280",
};

function getPlasticColor(className) {
  const upper = className?.toUpperCase() || "";
  for (const [key, color] of Object.entries(plasticColors)) {
    if (upper.includes(key)) return color;
  }
  return plasticColors.OTHER;
}

export default function HomeScreen() {
  const [image, setImage] = useState(null);
  const [result, setResult] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  const pickImage = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permission Required", "Gallery access is needed to select images.");
        return;
      }

      const pickerResult = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
      });

      if (!pickerResult.canceled) {
        await processImage(pickerResult.assets[0]);
      }
    } catch {
      Alert.alert("Error", "Failed to pick image.");
    }
  };

  const takePhoto = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permission Required", "Camera access is needed to take photos.");
        return;
      }

      const pickerResult = await ImagePicker.launchCameraAsync({
        quality: 0.8,
      });

      if (!pickerResult.canceled) {
        await processImage(pickerResult.assets[0]);
      }
    } catch {
      Alert.alert("Error", "Failed to take photo.");
    }
  };

  const processImage = async (selectedImage) => {
    try {
      const convertedImage = await ImageManipulator.manipulateAsync(
        selectedImage.uri,
        [{ resize: { width: 1024 } }],
        {
          compress: 0.8,
          format: ImageManipulator.SaveFormat.JPEG,
        }
      );

      const finalImage = {
        ...convertedImage,
        fileName: "plastic.jpg",
        mimeType: "image/jpeg",
      };

      setImage(finalImage);
      setResult(null);
      setAnalyzing(true);

      const response = await predictPlastic(finalImage);
      setResult(response);

      await saveToHistory({
        imageUri: finalImage.uri,
        result: response,
        date: new Date().toISOString(),
      });
    } catch (error) {
      Alert.alert("Analysis Failed", error?.response?.data?.message || "Could not analyze the image. Please try again.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handlePredict = async () => {
    if (!image) return;
    setAnalyzing(true);
    try {
      const response = await predictPlastic(image);
      setResult(response);
      await saveToHistory({
        imageUri: image.uri,
        result: response,
        date: new Date().toISOString(),
      });
    } catch (error) {
      Alert.alert("Analysis Failed", error?.response?.data?.message || "Could not analyze the image.");
    } finally {
      setAnalyzing(false);
    }
  };

  const resetScan = () => {
    setImage(null);
    setResult(null);
  };

  const sortedDetections = result?.detections
    ? [...result.detections].sort((a, b) => b.confidence - a.confidence)
    : [];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <MaterialCommunityIcons name="recycle" size={28} color={COLORS.white} />
          <Text style={styles.headerTitle}>PlasticID</Text>
        </View>
        <Text style={styles.headerSubtitle}>Identify plastic types instantly</Text>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentInner} bounces={false}>
        {!image ? (
          <View style={styles.uploadArea}>
            <View style={styles.uploadBox}>
              <MaterialCommunityIcons name="camera-burst" size={48} color={COLORS.primary} />
              <Text style={styles.uploadTitle}>Select a photo</Text>
              <Text style={styles.uploadSubtitle}>
                Take a photo or choose from your gallery
              </Text>
            </View>

            <View style={styles.buttonRow}>
              <TouchableOpacity style={styles.actionButton} onPress={takePhoto} activeOpacity={0.8}>
                <MaterialCommunityIcons name="camera" size={22} color={COLORS.white} />
                <Text style={styles.actionButtonText}>Camera</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.actionButton, styles.galleryButton]} onPress={pickImage} activeOpacity={0.8}>
                <MaterialCommunityIcons name="image-multiple" size={22} color={COLORS.primary} />
                <Text style={[styles.actionButtonText, styles.galleryButtonText]}>Gallery</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.analysisSection}>
            <View style={styles.imageCard}>
              <Image source={{ uri: image.uri }} style={styles.previewImage} />
              <TouchableOpacity style={styles.changeButton} onPress={resetScan} activeOpacity={0.8}>
                <MaterialCommunityIcons name="close" size={18} color={COLORS.white} />
              </TouchableOpacity>
            </View>

            {analyzing && (
              <View style={styles.analyzingOverlay}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.analyzingText}>Analyzing...</Text>
              </View>
            )}

            {!analyzing && result && (
              <View style={styles.resultsSection}>
                <View style={styles.resultHeader}>
                  <MaterialCommunityIcons name="check-circle" size={22} color={COLORS.primary} />
                  <Text style={styles.resultTitle}>Detection Results</Text>
                </View>

                {sortedDetections.map((item, index) => {
                  const barColor = getPlasticColor(item.class_name);
                  return (
                    <View key={index} style={styles.resultCard}>
                      <View style={styles.resultCardTop}>
                        <View style={styles.resultLabelRow}>
                          <MaterialCommunityIcons name="recycle" size={18} color={barColor} />
                          <Text style={[styles.className, { color: barColor }]}>
                            {item.class_name}
                          </Text>
                        </View>
                        <Text style={styles.confidenceText}>
                          {(item.confidence * 100).toFixed(1)}%
                        </Text>
                      </View>
                      <View style={styles.progressBarBg}>
                        <View
                          style={[
                            styles.progressBarFill,
                            {
                              width: `${(item.confidence * 100).toFixed(1)}%`,
                              backgroundColor: barColor,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  );
                })}

                <View style={styles.resultMeta}>
                  <Text style={styles.metaText}>
                    Model: {result.model || "N/A"}
                  </Text>
                  {/* <Text style={styles.metaText}>
                    Time: {result.inference_ms}ms
                  </Text> */}
                  {/* <Text style={styles.metaText}>
                    Objects: {result.count}
                  </Text> */}
                  <Text style={styles.metaText}>
                    Detecte Object: {result.detected_object || "N/A"}
                  </Text>
                </View>

                <TouchableOpacity style={styles.scanAgainButton} onPress={resetScan} activeOpacity={0.8}>
                  <MaterialCommunityIcons name="camera" size={20} color={COLORS.primary} />
                  <Text style={styles.scanAgainText}>Scan Another</Text>
                </TouchableOpacity>
              </View>
            )}

            {!analyzing && !result && image && (
              <View style={styles.readySection}>
                <MaterialCommunityIcons name="image-check" size={40} color={COLORS.primary} />
                <Text style={styles.readyText}>Image ready</Text>
                <TouchableOpacity style={styles.predictButton} onPress={handlePredict} activeOpacity={0.8}>
                  <MaterialCommunityIcons name="magnify-scan" size={22} color={COLORS.white} />
                  <Text style={styles.predictButtonText}>Analyze Plastic Type</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === "ios" ? 60 : 40,
    paddingBottom: 24,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: COLORS.white,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.85)",
    marginTop: 4,
    marginLeft: 38,
  },
  content: {
    flex: 1,
  },
  contentInner: {
    padding: 20,
    paddingBottom: 40,
  },
  uploadArea: {
    marginTop: 20,
  },
  uploadBox: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderStyle: "dashed",
    padding: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  uploadTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.text,
    marginTop: 16,
  },
  uploadSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 6,
    textAlign: "center",
    lineHeight: 18,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 20,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 14,
    elevation: 2,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  galleryButton: {
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: COLORS.primary,
    elevation: 0,
    shadowOpacity: 0,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.white,
  },
  galleryButtonText: {
    color: COLORS.primary,
  },
  analysisSection: {
    marginTop: 20,
  },
  imageCard: {
    position: "relative",
    borderRadius: 16,
    overflow: "hidden",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  previewImage: {
    width: "100%",
    height: width * 0.7,
    borderRadius: 16,
    resizeMode: "cover",
  },
  changeButton: {
    position: "absolute",
    top: 12,
    right: 12,
    backgroundColor: "rgba(0,0,0,0.5)",
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  analyzingOverlay: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 12,
  },
  analyzingText: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  readySection: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 12,
  },
  readyText: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  predictButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 14,
    elevation: 3,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    marginTop: 8,
  },
  predictButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.white,
  },
  resultsSection: {
    marginTop: 8,
  },
  resultHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.text,
  },
  resultCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  resultCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  resultLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  className: {
    fontSize: 16,
    fontWeight: "700",
  },
  confidenceText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
  },
  progressBarBg: {
    height: 8,
    backgroundColor: "#f1f5f9",
    borderRadius: 4,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 4,
  },
  resultMeta: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    marginTop: 12,
    gap: 6,
  },
  metaText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  scanAgainButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 20,
  },
  scanAgainText: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.primary,
  },
});
