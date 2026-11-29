import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { Button, Image, Pressable, Text, View } from "react-native";

function HomeScreen() {
  return (
    <View style={style.container}>
      <Pressable
        style={({ pressed }) => [
          style.mainBtn,
          pressed && style.mainBtnPressed, // Visual feedback on press
        ]}
        onPress={() => router.push("/Timer")}
      >
        <Image
          source={require("../../assets/icon.png")}
          style={style.btnIcon}
        />
        <Text>Timer</Text>
      </Pressable>
      <Pressable
        style={({ pressed }) => [
          style.mainBtn,
          pressed && style.mainBtnPressed, // Visual feedback on press
        ]}
        onPress={() => router.push("/guides")}
      >
        <Image
          source={require("../../assets/icon.png")}
          style={style.btnIcon}
        />
        <Text>Forecast</Text>
      </Pressable>
      <Pressable
        style={({ pressed }) => [
          style.mainBtn,
          pressed && style.mainBtnPressed, // Visual feedback on press
        ]}
        onPress={() => router.push("/scan")}
      >
        <Image
          source={require("../../assets/icon.png")}
          style={style.btnIcon}
        />
        <Text>Scan</Text>
      </Pressable>
      <Pressable
        style={({ pressed }) => [
          style.mainBtn,
          pressed && style.mainBtnPressed, // Visual feedback on press
        ]}
        onPress={() => router.push("/guides")}
      >
        <Image
          source={require("../../assets/icon.png")}
          style={style.btnIcon}
        />
        <Text>Guides</Text>
      </Pressable>
    </View>
  );
}

export default HomeScreen;

const style = {
  container: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-around",
    alignItems: "center",
    alignContent: "center",
    padding: 20,
    height: "100%",
  },

  mainBtn: {
    minWidth: 100,
    minHeight: 100,
    backgroundColor: "lightblue",
    textAlign: "center",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    flexDirection: "column",
    gap: 10,
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  mainBtnPressed: {
    backgroundColor: "blue",
  },
  btnIcon: {
    maxWidth: 50,
    maxHeight: 50,
  },
};
