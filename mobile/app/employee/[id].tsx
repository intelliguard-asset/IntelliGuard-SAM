import { EmployeeActionDialogs } from "@/components/employee-detail/EmployeeActionDialogs";
import { EmployeeDetailCards } from "@/components/employee-detail/EmployeeDetailCards";
import { LAYOUT } from "@/constants/theme";
import { getCurrentUser } from "@/services/api.client";
import { fetchAssets } from "@/services/asset.service";
import { fetchUserById } from "@/services/user.service";
import { UserSummary } from "@/types/api";
import { normalizeAsset, NormalizedAsset, readAssignedUserId } from "@/utils/assetAdapter";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { Button, IconButton, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

export default function EmployeeInfoScreen() {
  const { id } = useLocalSearchParams();
  const theme = useTheme();
  const router = useRouter();

  const employeeId = useMemo(() => (Array.isArray(id) ? id[0] : id), [id]);

  const [employee, setEmployee] = useState<UserSummary | null>(null);
  const [assignedAssets, setAssignedAssets] = useState<NormalizedAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteVisible, setDeleteVisible] = useState(false);

  const hasLoadedRef = useRef(false);

  const loadEmployee = useCallback(
    async (showLoading = true) => {
      if (!employeeId) {
        setLoading(false);
        return;
      }

      try {
        if (showLoading) setLoading(true);

        const [userData, allAssets] = await Promise.all([
          fetchUserById(employeeId),
          fetchAssets().catch(() => []),
        ]);

        setEmployee(userData);

        const targetUserId = Number(employeeId);
        const userAssets = allAssets
          .filter((asset) => readAssignedUserId(asset) === targetUserId)
          .map(normalizeAsset);
        setAssignedAssets(userAssets);
      } catch (err) {
        console.error("Failed to load employee details:", err);
        setEmployee(null);
      } finally {
        setLoading(false);
      }
    },
    [employeeId]
  );

  useFocusEffect(
    useCallback(() => {
      const isInitial = !hasLoadedRef.current;
      loadEmployee(isInitial);
      hasLoadedRef.current = true;
    }, [loadEmployee])
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/employeePage");
    }
  };

  if (loading && !employee) {
    return (
      <View
        style={[
          styles.centerContainer,
          { backgroundColor: theme.colors.background },
        ]}
      >
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (!employee) {
    return (
      <SafeAreaView
        edges={["top"]}
        style={[
          styles.centerContainer,
          { backgroundColor: theme.colors.background },
        ]}
      >
        <IconButton
          icon="alert-circle"
          size={48}
          iconColor={theme.colors.error}
        />
        <Text
          variant="headlineSmall"
          style={{ color: theme.colors.onBackground }}
        >
          Employee Not Found
        </Text>
        <Button mode="contained" onPress={handleBack} style={styles.backButton}>
          Go Back to Directory
        </Button>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={["top"]}
      style={[
        styles.mainContainer,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <View
        style={[
          styles.header,
          { borderBottomColor: theme.colors.outlineVariant },
        ]}
      >
        <View style={styles.headerInner}>
          <IconButton icon="arrow-left" size={24} onPress={handleBack} />
          <Text
            variant="headlineSmall"
            style={[styles.headerTitle, { color: theme.colors.onSurface }]}
          >
            Employee Details
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentContainer}>
          <View style={styles.actionRow}>
            <Button
              mode="outlined"
              icon="pencil"
              onPress={() =>
                router.push({
                  pathname: "/employee/edit",
                  params: { id: String(employee.userId) },
                })
              }
            >
              Edit
            </Button>
            {getCurrentUser()?.role === "Administrator" && (
              <Button
                mode="outlined"
                icon="delete"
                textColor={theme.colors.error}
                style={{ borderColor: theme.colors.error }}
                onPress={() => setDeleteVisible(true)}
              >
                Delete
              </Button>
            )}
          </View>

          <EmployeeDetailCards
            employee={employee}
            assignedAssets={assignedAssets}
          />
        </View>
      </ScrollView>

      <EmployeeActionDialogs
        deleteVisible={deleteVisible}
        setDeleteVisible={setDeleteVisible}
        employee={employee}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  header: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 4,
  },
  headerInner: {
    width: "100%",
    maxWidth: LAYOUT.DETAIL_MAX_WIDTH,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
  },
  headerTitle: {
    fontWeight: "bold",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 60,
  },
  contentContainer: {
    width: "100%",
    maxWidth: LAYOUT.DETAIL_MAX_WIDTH,
    alignSelf: "center",
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginBottom: 15,
  },
  backButton: {
    marginTop: 20,
  },
});