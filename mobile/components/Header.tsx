import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Appbar, Avatar, Text, useTheme } from "react-native-paper";

const Header = () => {
  const theme = useTheme();
  const router = useRouter();

  const handleLogout = () => {
    router.replace("/login" as any);
  };

  return (
    <Appbar.Header
      elevated={false}
      style={[
        styles.header,
        {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.outlineVariant,
        },
      ]}
    >
      <Avatar.Image
        size={40}
        source={require("@/assets/images/intelliGuardLogoWithText.png")}
        style={styles.logo}
      />

      <View style={styles.textContainer}>
        <Text
          variant="titleMedium"
          style={[styles.mainTitle, { color: theme.colors.onSurface }]}
        >
          Intelliguard SAM
        </Text>
        <Text
          variant="bodySmall"
          style={[styles.subTitle, { color: theme.colors.onSurfaceVariant }]}
        >
          Smart Asset Manager
        </Text>
      </View>

      <Appbar.Action
        icon="logout"
        iconColor={theme.colors.onSurface}
        onPress={handleLogout}
        accessibilityLabel="Log out"
      />
    </Appbar.Header>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  logo: {
    marginRight: 12,
    backgroundColor: "transparent",
  },
  textContainer: {
    flex: 1,
    justifyContent: "center",
  },
  mainTitle: {
    fontWeight: "bold",
    lineHeight: 20,
  },
  subTitle: {
    lineHeight: 14,
  },
});

export default Header;
