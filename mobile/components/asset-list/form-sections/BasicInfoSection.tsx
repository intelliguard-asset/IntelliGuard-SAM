import { STATUS_OPTIONS } from "@/constants/AssetConstants";
import React, { useState } from "react";
import { Keyboard, Pressable, View } from "react-native";
import { Card, Menu, Text, TextInput } from "react-native-paper";

export const BasicInfoSection = ({ form, updateField }: any) => {
  const [statusVisible, setStatusVisible] = useState(false);

  return (
    <Card style={{ marginBottom: 16 }} elevation={1}>
      <Card.Content>
        <Text
          variant="titleMedium"
          style={{ fontWeight: "bold", marginBottom: 12 }}
        >
          Basic Information
        </Text>

        <TextInput
          label="Serial Number *"
          value={form.serialNumber}
          onChangeText={(t) => updateField("serialNumber", t)}
          mode="outlined"
          style={{ marginBottom: 12 }}
        />

        <TextInput
          label="Model *"
          value={form.model}
          onChangeText={(t) => updateField("model", t)}
          mode="outlined"
          style={{ marginBottom: 12 }}
        />

        <Menu
          visible={statusVisible}
          onDismiss={() => setStatusVisible(false)}
          anchor={
            <Pressable
              onPress={() => {
                Keyboard.dismiss();
                setStatusVisible(true);
              }}
            >
              <View pointerEvents="none">
                <TextInput
                  label="Status"
                  value={form.status}
                  mode="outlined"
                  right={<TextInput.Icon icon="chevron-down" />}
                />
              </View>
            </Pressable>
          }
        >
          {STATUS_OPTIONS.map((opt) => (
            <Menu.Item
              key={opt}
              onPress={() => {
                updateField("status", opt);
                setStatusVisible(false);
              }}
              title={opt}
            />
          ))}
        </Menu>
      </Card.Content>
    </Card>
  );
};
