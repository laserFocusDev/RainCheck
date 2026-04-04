import React from "react";
import { View, ActivityIndicator } from "react-native";

export default function LoadingSpinner({ fullScreen = false }) {
  return (
    <View
      style={{
        flex: fullScreen ? 1 : undefined,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <ActivityIndicator size="large" />
    </View>
  );
}