import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

const MAX = 24000;

export async function pickProfilePhoto() {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Dozvola za slike je isključena. Slika nije obavezna.');
  }
  const picked = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });
  if (picked.canceled || !picked.assets?.[0]) return null;
  let compress = 0.7;
  while (compress >= 0.4) {
    const result = await manipulateAsync(
      picked.assets[0].uri,
      [{ resize: { width: 128 } }],
      { compress, format: SaveFormat.JPEG, base64: true },
    );
    if (result.base64) {
      const data = 'data:image/jpeg;base64,' + result.base64;
      if (data.length <= MAX) return data;
    }
    compress -= 0.1;
  }
  throw new Error('Slika je prevelika. Probaj manju.');
}
