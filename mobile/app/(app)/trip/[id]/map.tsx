import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import * as Location from "expo-location";
import { StyleSheet, Text, View } from "react-native";
import { DESTINATIONS, destinationById } from "@globe/shared";
import { Screen } from "@/components/Screen";
import { TripNav } from "@/components/TripNav";
import { Button, Chip, Copy, Field, Notice } from "@/components/ui";
import { useLoad } from "@/hooks/useLoad";
import { loadTrip, updateTrip } from "@/lib/data";
import { dataErrorMessage } from "@/lib/errors";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { colors, fonts } from "@/theme";

const KINDS = ["pin", "star", "food", "stay"];
const STYLES = ["paper", "ocean", "night", "plain"];

export default function MapScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const userId = session?.user.id ?? "";
  const trip = useLoad(() => loadTrip(id ?? "", userId), [id, userId]);
  const pins = useLoad(async () => {
    if (!supabase) throw new Error("Supabase is not connected.");
    const result = await supabase.from("map_pins").select("*").eq("group_id", id).order("created_at");
    if (result.error) throw new Error(dataErrorMessage(result.error));
    return result.data ?? [];
  }, [id]);
  const shares = useLoad(async () => {
    if (!supabase) throw new Error("Supabase is not connected.");
    const result = await supabase.from("location_shares").select("*").eq("group_id", id).eq("sharing", true);
    if (result.error) throw new Error(dataErrorMessage(result.error));
    const fresh = (result.data ?? []).filter((row) => Date.now() - new Date(String(row.updated_at)).getTime() < 2 * 60 * 60 * 1000);
    return fresh;
  }, [id]);
  const [label, setLabel] = useState("Meet here");
  const [note, setNote] = useState("");
  const [kind, setKind] = useState("pin");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const destination = destinationById(String(trip.data?.group.destination_id ?? ""));

  async function dropPin() {
    if (!supabase) return;
    const latitude = Number(lat || destination?.lat);
    const longitude = Number(lng || destination?.lng);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      setNotice("Add a latitude and longitude, or choose a destination first.");
      return;
    }
    const result = await supabase.from("map_pins").insert({
      group_id: id,
      user_id: userId,
      lat: latitude,
      lng: longitude,
      label: label.trim() || "Meet here",
      note,
      kind,
    });
    if (result.error) setNotice(dataErrorMessage(result.error));
    else {
      setNote("");
      await pins.reload();
    }
  }

  async function shareLocation(sharing: boolean) {
    if (!supabase) return;
    try {
      if (sharing) {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (!permission.granted) throw new Error("Location permission is needed to share where you are.");
        const position = await Location.getCurrentPositionAsync({});
        const result = await supabase.from("location_shares").upsert({
          group_id: id,
          user_id: userId,
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          sharing: true,
          updated_at: new Date().toISOString(),
        });
        if (result.error) throw new Error(dataErrorMessage(result.error));
      } else {
        const result = await supabase.from("location_shares").upsert({
          group_id: id,
          user_id: userId,
          lat: 0,
          lng: 0,
          sharing: false,
          updated_at: new Date().toISOString(),
        });
        if (result.error) throw new Error(dataErrorMessage(result.error));
      }
      await shares.reload();
    } catch (err) {
      setNotice(dataErrorMessage(err));
    }
  }

  return (
    <Screen kicker="The shared map" title="Places on this trip">
      <TripNav id={id ?? ""} />
      <Copy>Leaflet stays on the desktop site. On the phone, pins keep the same coordinates, notes, and route order.</Copy>
      {destination ? <Copy>{destination.name} · {destination.lat}, {destination.lng}</Copy> : <Copy>No destination chosen yet. Drop the first pin with coordinates.</Copy>}
      {pins.error ? <Notice tone="error">{pins.error}</Notice> : null}
      {notice ? <Notice tone="error">{notice}</Notice> : null}
      {pins.data && pins.data.length === 0 ? <Copy>Drop the first pin.</Copy> : null}
      {pins.data?.map((pin) => (
        <View key={String(pin.id)} style={styles.card}>
          <Text style={styles.heading}>{String(pin.label)}</Text>
          <Copy>{String(pin.kind)} · {String(pin.lat)}, {String(pin.lng)}</Copy>
          {pin.note ? <Copy>{String(pin.note)}</Copy> : null}
          <Button label="Remove pin" tone="secondary" onPress={async () => {
            if (!supabase) return;
            await supabase.from("map_pins").delete().eq("id", pin.id);
            await pins.reload();
          }} />
        </View>
      ))}
      <Field label="Pin label" value={label} onChangeText={setLabel} />
      <Field label="Note for the next pin" value={note} onChangeText={setNote} />
      <Field label="Latitude" value={lat} onChangeText={setLat} keyboardType="decimal-pad" placeholder={destination ? String(destination.lat) : "40.63"} />
      <Field label="Longitude" value={lng} onChangeText={setLng} keyboardType="decimal-pad" placeholder={destination ? String(destination.lng) : "14.60"} />
      <View style={styles.chips}>{KINDS.map((item) => <Chip key={item} label={item} on={kind === item} onPress={() => setKind(item)} />)}</View>
      <Button label="Drop pin" onPress={dropPin} />
      <Text style={styles.heading}>Catalog places</Text>
      {(destination ? [destination] : DESTINATIONS.slice(0, 4)).map((place) => (
        <Button key={place.id} label={`Use ${place.name}`} tone="secondary" onPress={() => { setLat(String(place.lat)); setLng(String(place.lng)); setLabel(place.name); }} />
      ))}
      <Text style={styles.heading}>Map style</Text>
      <View style={styles.chips}>
        {STYLES.map((item) => (
          <Chip key={item} label={item} on={trip.data?.group.map_style === item} onPress={async () => {
            try {
              await updateTrip(id ?? "", { map_style: item });
              await trip.reload();
            } catch (err) {
              setNotice(dataErrorMessage(err));
            }
          }} />
        ))}
      </View>
      {trip.data?.role !== "creator" ? <Copy>Only the host can change map style and privacy, because those are group settings.</Copy> : null}
      <Button label="Share my location" tone="secondary" onPress={() => shareLocation(true)} />
      <Button label="Stop sharing" tone="secondary" onPress={() => shareLocation(false)} />
      {shares.data?.map((share) => (
        <Copy key={String(share.user_id)}>{share.user_id === userId ? "You" : "A member"} · {String(share.lat)}, {String(share.lng)}</Copy>
      ))}
      <Text style={styles.heading}>Route and sharing</Text>
      <Button label="Connect pins in this order" tone="secondary" onPress={async () => {
        if (!supabase) return;
        const ordered = pins.data ?? [];
        for (let index = 0; index < ordered.length; index += 1) {
          await supabase.from("map_pins").update({ route_order: index + 1 }).eq("id", ordered[index].id);
        }
        await pins.reload();
      }} />
      {trip.data?.role === "creator" ? (
        <>
          <Button label="Group only" tone="secondary" onPress={() => updateTrip(id ?? "", { map_privacy: "group" }).then(() => trip.reload()).catch((err) => setNotice(dataErrorMessage(err)))} />
          <Button label="Anyone with the link" tone="secondary" onPress={() => updateTrip(id ?? "", { map_privacy: "link", map_share_token: trip.data?.group.map_share_token || crypto.randomUUID() }).then(() => trip.reload()).catch((err) => setNotice(dataErrorMessage(err)))} />
        </>
      ) : null}
      <Copy>Privacy: {String(trip.data?.group.map_privacy ?? "group")}</Copy>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.ink, fontFamily: fonts.display, fontSize: 22 },
  card: { backgroundColor: colors.cloud, padding: 12, gap: 6 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
