
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { sendOtp, verifyOtp, getWallet, topUpWallet } from "./src/api";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function App() {
  const [balance, setBalance] = useState(0);
  const [topUpAmount, setTopUpAmount] = useState("100");
  const [walletLoading, setWalletLoading] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpScreen, setOtpScreen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    if (phone.length !== 10) {
      Alert.alert("Invalid number", "Please enter a valid 10-digit phone number.");
      return;
    }

    try {
      setLoading(true);

      const result = await sendOtp(`+91${phone}`);

      setOtpScreen(true);

      Alert.alert(
        "OTP sent",
        result.otp
          ? `Your development OTP is ${result.otp}`
          : "Please check your phone for the OTP."
      );
    } catch (error) {
      Alert.alert(
        "Request failed",
        error instanceof Error ? error.message : "Unable to send OTP."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp.trim()) {
      Alert.alert("Missing OTP", "Please enter your OTP.");
      return;
    }

    try {
      setLoading(true);

      const result = await verifyOtp(`+91${phone}`, otp.trim());

      console.log("LOGIN RESPONSE:", result);

      await AsyncStorage.setItem("token", result.token);
      await AsyncStorage.setItem("user", JSON.stringify(result.user));

      setIsLoggedIn(true);
      loadWallet();
    } catch (error) {
      console.log("LOGIN ERROR:", error);

      Alert.alert(
        "Login Failed",
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };


  const loadWallet = async () => {
    try {
      setWalletLoading(true);

      const token = await AsyncStorage.getItem("token");

      if (!token) {
        throw new Error("Please login again.");
      }

      const result = await getWallet(token);
      setBalance(result.balance);
    } catch (error) {
      Alert.alert(
        "Wallet Error",
        error instanceof Error ? error.message : "Unable to load wallet."
      );
    } finally {
      setWalletLoading(false);
    }
  };

  const handleTopUp = async () => {
    const amount = Number(topUpAmount);

    if (!Number.isInteger(amount) || amount < 1 || amount > 1000) {
      Alert.alert("Invalid amount", "Enter an amount between ₹1 and ₹1000.");
      return;
    }

    try {
      setWalletLoading(true);

      const token = await AsyncStorage.getItem("token");

      if (!token) {
        throw new Error("Please login again.");
      }

      const result = await topUpWallet(token, amount);

      setBalance(result.balance);
      setTopUpAmount("");

      Alert.alert("Success", "Wallet topped up successfully!");
    } catch (error) {
      Alert.alert(
        "Top-up Failed",
        error instanceof Error ? error.message : "Please try again."
      );
    } finally {
      setWalletLoading(false);
    }
  };



  if (isLoggedIn) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : "height"}>

            <Text style={styles.logo}>Pulse</Text>

            <Text style={styles.heading}>My Wallet</Text>

            <View style={styles.walletCard}>
              <Text style={styles.walletLabel}>Available Balance</Text>

              <Text style={styles.walletBalance}>
                ₹{balance}
              </Text>

              {walletLoading && (
                <ActivityIndicator color="#FFFFFF" />
              )}
            </View>

            <Text style={styles.label}>Top Up Wallet</Text>

            <TextInput
              style={styles.otpInput}
              placeholder="Enter amount"
              keyboardType="number-pad"
              value={topUpAmount}
              onChangeText={setTopUpAmount}
            />

            <TouchableOpacity
              style={styles.button}
              onPress={handleTopUp}
              disabled={walletLoading}
            >
              <Text style={styles.buttonText}>Add Money</Text>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </View>
      </SafeAreaView>
    );
  }


  if (otpScreen) {
    return (
      <SafeAreaView style={styles.container}>
        <View
          style={[
            styles.content,
            {
              justifyContent: "center",
              paddingBottom: 10,
            },
          ]}
        >
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior="padding"
            keyboardVerticalOffset={0}
          >
            <Text style={styles.logo}>Pulse</Text>
            <Text style={styles.heading}>Verify your number</Text>
            <Text style={styles.subtitle}>
              Enter the OTP sent to +91 {phone}.
            </Text>

            <Text style={styles.label}>Enter OTP</Text>

            <TextInput
              style={styles.otpInput}
              placeholder="Enter OTP"
              keyboardType="number-pad"
              maxLength={6}
              value={otp}
              onChangeText={setOtp}
            />

            <TouchableOpacity
              style={styles.button}
              onPress={handleVerifyOtp}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>Verify OTP</Text>
              )}
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </View>

      </SafeAreaView>
    );
  }




  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.content}>
          <Text style={styles.logo}>Pulse</Text>
          <Text style={styles.heading}>Welcome to Pulse</Text>
          <Text style={styles.subtitle}>
            Connect with people through meaningful conversations.
          </Text>

          <Text style={styles.label}>Phone Number</Text>

          <View style={styles.phoneContainer}>
            <Text style={styles.countryCode}>+91</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter 10-digit number"
              keyboardType="phone-pad"
              maxLength={10}
              value={phone}
              onChangeText={setPhone}
            />
          </View>

          <TouchableOpacity
            style={styles.button}
            onPress={handleContinue}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Continue</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.footer}>
            By continuing, you agree to our Terms and Privacy Policy.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  logo: {
    fontSize: 36,
    fontWeight: "bold",
    color: "#6C63FF",
    marginBottom: 35,
  },
  heading: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#171717",
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 15,
    color: "#777777",
    lineHeight: 23,
    marginBottom: 35,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 10,
    color: "#333333",
  },
  phoneContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#DDDDDD",
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 55,
  },
  countryCode: {
    fontSize: 16,
    fontWeight: "600",
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
  },
  otpInput: {
    height: 55,
    borderWidth: 1,
    borderColor: "#DDDDDD",
    borderRadius: 12,
    paddingHorizontal: 15,
    fontSize: 18,
  },
  button: {
    backgroundColor: "#6C63FF",
    height: 55,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 25,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  footer: {
    textAlign: "center",
    color: "#999999",
    fontSize: 12,
    marginTop: 25,
    lineHeight: 18,
  },

  walletCard: {
    backgroundColor: "#6C63FF",
    borderRadius: 18,
    padding: 25,
    marginBottom: 35,
  },

  walletLabel: {
    color: "#FFFFFF",
    fontSize: 15,
  },

  walletBalance: {
    color: "#FFFFFF",
    fontSize: 36,
    fontWeight: "bold",
    marginTop: 12,
  },
});
