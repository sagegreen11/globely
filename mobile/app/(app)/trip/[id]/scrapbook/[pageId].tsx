import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { STICKERS, type ScrapObject } from "@globe/shared";
import { SvgXml } from "react-native-svg";
import { Screen } from "@/components/Screen";
import { TripNav } from "@/components/TripNav";
import { Button, Copy, Field, Notice } from "@/components/ui";
import { dataErrorMessage } from "@/lib/errors";
import { newId } from "@/lib/ids";
import { pickPhoto, signedPhotoUrl, uploadPickedPhoto } from "@/lib/photos";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { colors, fonts } from "@/theme";

export default function ScrapbookPageScreen() {
  const { id, pageId } = useLocalSearchParams<{ id: string; pageId: string }>();
  const { session } = useSession();
  const [title, setTitle] = useState("Page");
  const [objects, setObjects] = useState<ScrapObject[]>([]);
  const [version, setVersion] = useState(1);
  const [note, setNote] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string | null>(null);

  async function load() {
    if (!supabase || !pageId) return;
    const result = await supabase.from("scrapbook_pages").select("*").eq("id", pageId).maybeSingle();
    if (result.error) {
      setNotice(dataErrorMessage(result.error));
      return;
    }
    if (!result.data) {
      setNotice("That page is gone.");
      return;
    }
    setTitle(String(result.data.title));
    setObjects(Array.isArray(result.data.objects) ? (result.data.objects as ScrapObject[]) : []);
    setVersion(Number(result.data.version ?? 1));
  }

  useEffect(() => {
    load().catch((err) => setNotice(dataErrorMessage(err)));
  }, [pageId]);

  useEffect(() => {
    objects.forEach((object) => {
      if (!object.photoId) return;
      signedPhotoUrl(object.photoId).then((url) => {
        if (url) setPhotos((current) => ({ ...current, [object.photoId!]: url }));
      }).catch(() => undefined);
    });
  }, [objects]);

  async function save(next: ScrapObject[]) {
    if (!supabase || !session?.user.id) return;
    const result = await supabase
      .from("scrapbook_pages")
      .update({ objects: next, version: version + 1, updated_by: session.user.id, updated_at: new Date().toISOString() })
      .eq("id", pageId)
      .eq("version", version)
      .select("version")
      .maybeSingle();
    if (result.error) {
      setNotice(dataErrorMessage(result.error));
      return;
    }
    if (!result.data) {
      setNotice("Someone else saved this page. The latest version is loading.");
      await load();
      return;
    }
    setObjects(next);
    setVersion(Number(result.data.version));
    setNotice("Page saved.");
  }

  function move(dx: number, dy: number) {
    if (!selected) return;
    setObjects(objects.map((object) => object.id === selected ? { ...object, x: object.x + dx, y: object.y + dy } : object));
  }

  return (
    <Screen kicker="Scrapbook page" title={title}>
      <TripNav id={id ?? ""} />
      {notice ? <Notice>{notice}</Notice> : null}
      <View style={styles.board}>
        {objects.slice().sort((a, b) => a.z - b.z).map((object) => {
          const sticker = STICKERS.find((item) => item.id === object.stickerId);
          return (
            <Pressable
              key={object.id}
              onPress={() => setSelected(object.id)}
              style={[
                styles.object,
                {
                  left: Math.max(0, object.x / 3),
                  top: Math.max(0, object.y / 3),
                  width: Math.max(48, object.w / 3),
                  minHeight: Math.max(32, object.h / 4),
                  transform: [{ rotate: `${object.rotation}deg` }],
                  borderColor: selected === object.id ? colors.ocean : "transparent",
                },
              ]}
            >
              {sticker ? <SvgXml xml={sticker.svg} width="100%" height={72} /> : null}
              {object.photoId && photos[object.photoId] ? <Text style={styles.caption}>Photograph</Text> : null}
              {object.text ? <Text style={styles.caption}>{object.text}</Text> : null}
              {object.kind === "tape" ? <View style={styles.tape} /> : null}
            </Pressable>
          );
        })}
      </View>
      <View style={styles.row}>
        <Button label="Left" tone="secondary" onPress={() => move(-12, 0)} />
        <Button label="Right" tone="secondary" onPress={() => move(12, 0)} />
        <Button label="Up" tone="secondary" onPress={() => move(0, -12)} />
        <Button label="Down" tone="secondary" onPress={() => move(0, 12)} />
      </View>
      <Button label="Rotate" tone="secondary" onPress={() => {
        if (!selected) return;
        setObjects(objects.map((object) => object.id === selected ? { ...object, rotation: object.rotation + 8 } : object));
      }} />
      <Button label="Make larger" tone="secondary" onPress={() => {
        if (!selected) return;
        setObjects(objects.map((object) => object.id === selected ? { ...object, w: object.w + 20, h: object.h + 16 } : object));
      }} />
      <Field label="Note for the page" value={note} onChangeText={setNote} />
      <Button label="Add note" tone="secondary" onPress={() => {
        if (!note.trim()) return;
        const next = [...objects, { id: newId(), kind: "note" as const, x: 40, y: 40, w: 220, h: 90, rotation: -2, z: objects.length + 1, text: note.trim(), bg: "#d5e6ef" }];
        setNote("");
        save(next).catch((err) => setNotice(dataErrorMessage(err)));
      }} />
      <Button label="Add shell sticker" tone="secondary" onPress={() => {
        const next = [...objects, { id: newId(), kind: "sticker" as const, stickerId: "shell", x: 80, y: 120, w: 120, h: 120, rotation: 8, z: objects.length + 1 }];
        save(next).catch((err) => setNotice(dataErrorMessage(err)));
      }} />
      <Button label="Add photo" tone="secondary" onPress={async () => {
        try {
          const asset = await pickPhoto(false);
          if (!asset || !session?.user.id) return;
          const photo = await uploadPickedPhoto(asset, session.user.id, id);
          const next = [...objects, { id: newId(), kind: "photo" as const, photoId: photo.id, x: 60, y: 80, w: 200, h: 160, rotation: -3, z: objects.length + 1, frame: "polaroid" as const }];
          await save(next);
        } catch (err) {
          setNotice(dataErrorMessage(err));
        }
      }} />
      <Button label="Save page" onPress={() => save(objects).catch((err) => setNotice(dataErrorMessage(err)))} />
      <Copy>Pages keep the same object list and version the desktop scrapbook uses. A stale save reloads the latest page.</Copy>
    </Screen>
  );
}

const styles = StyleSheet.create({
  board: { height: 420, backgroundColor: "#fffdf7", borderWidth: 1, borderColor: "#d5e6ef", overflow: "hidden" },
  object: { position: "absolute", borderWidth: 1, padding: 4, backgroundColor: "rgba(255,253,247,0.92)" },
  caption: { color: colors.espresso, fontFamily: fonts.hand, fontSize: 18 },
  tape: { height: 18, backgroundColor: "#d5e6ef" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
