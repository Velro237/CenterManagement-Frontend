import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { router } from "expo-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Button, Chip, Text } from "react-native-paper";

import { branchMembershipId } from "@/api/orgs";
import { useAuth } from "@/auth/AuthProvider";
import { palette, radius, shadow } from "@/theme";

/**
 * Owner home of a network head: says which branch the numbers below belong to,
 * switches branch in one tap and opens the comparison of all branches.
 */
export function OrgBanner() {
  const { t } = useTranslation();
  const { organisations, active, memberships, setActive } = useAuth();
  const orgs = organisations ?? [];
  if (orgs.length === 0) return null;
  return (
    <>
      {orgs.map((o) => {
        const inNetwork = o.centres.some((c) => c.id === active?.centre_id);
        return (
          <View
            key={o.id}
            style={[styles.box, shadow]}
            testID={`org-banner-${o.id}`}
          >
            <View style={styles.head}>
              <MaterialCommunityIcons
                name="domain"
                size={22}
                color={palette.brand}
              />
              <View style={styles.flex}>
                <Text variant="titleMedium" style={styles.title}>
                  {o.name}
                </Text>
                <Text variant="bodySmall" style={styles.muted}>
                  {t("org.head_of", { count: o.centres.length })}
                </Text>
              </View>
              <Button
                mode="contained"
                icon="table-large"
                onPress={() => router.push(`/org/${o.id}`)}
                testID={`org-open-${o.id}`}
              >
                {t("org.compare_all")}
              </Button>
            </View>
            {inNetwork && active?.centre_name ? (
              <Text
                variant="bodyMedium"
                style={styles.current}
                testID="org-current-branch"
              >
                {t("org.viewing", { name: active.centre_name })}
              </Text>
            ) : null}
            <View style={styles.chips}>
              {o.centres.map((c) => {
                const mid = branchMembershipId(memberships, c.id);
                const selected = c.id === active?.centre_id;
                return (
                  <Chip
                    key={c.id}
                    selected={selected}
                    showSelectedOverlay
                    icon={selected ? "check" : "office-building-outline"}
                    disabled={!mid}
                    onPress={
                      mid && !selected ? () => void setActive(mid) : undefined
                    }
                    testID={`org-branch-chip-${c.id}`}
                  >
                    {c.city ? `${c.name} · ${c.city}` : c.name}
                  </Chip>
                );
              })}
            </View>
          </View>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: "#FFFFFF",
    borderRadius: radius.lg,
    padding: 16,
    gap: 10,
    borderLeftWidth: 4,
    borderLeftColor: palette.brand,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
  },
  flex: { flex: 1, minWidth: 160 },
  title: { fontWeight: "700", color: palette.ink },
  muted: { color: palette.muted },
  current: { color: palette.ink, fontWeight: "600" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
