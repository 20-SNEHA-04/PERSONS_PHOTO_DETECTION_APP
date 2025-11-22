import { CameraView, useCameraPermissions } from 'expo-camera';
import { useState, useRef } from 'react';
import {
  Button,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Camera, FlipHorizontal } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'expo-router';

export default function CameraScreen() {
  const [facing, setFacing] = useState<'back' | 'front'>('front');
  const [permission, requestPermission] = useCameraPermissions();
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const cameraRef = useRef<CameraView>(null);
  const router = useRouter();

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>
          We need your permission to use the camera
        </Text>
        <Button onPress={requestPermission} title="Grant Permission" />
      </View>
    );
  }

  function toggleCameraFacing() {
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  }

  async function takePicture() {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a name');
      return;
    }

    if (!cameraRef.current) {
      return;
    }

    try {
      setSaving(true);

      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.7,
        base64: true,
      });

      if (!photo || !photo.base64) {
        Alert.alert('Error', 'Failed to capture photo');
        return;
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        Alert.alert('Error', 'You must be logged in');
        return;
      }

      const fileName = `${user.id}/${Date.now()}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from('photos')
        .upload(fileName, decode(photo.base64), {
          contentType: 'image/jpeg',
        });

      if (uploadError) {
        Alert.alert('Error', 'Failed to upload photo');
        return;
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from('photos').getPublicUrl(fileName);

      const { error: dbError } = await supabase.from('persons').insert({
        name: name.trim(),
        photo_url: publicUrl,
        user_id: user.id,
      });

      if (dbError) {
        Alert.alert('Error', 'Failed to save person details');
        return;
      }

      setName('');
      Alert.alert('Success', 'Person saved successfully');
      router.push('/(tabs)');
    } catch (error) {
      Alert.alert('Error', 'Something went wrong');
    } finally {
      setSaving(false);
    }
  }

  function decode(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  }

  return (
    <View style={styles.container}>
      <CameraView style={styles.camera} facing={facing} ref={cameraRef}>
        <View style={styles.topContainer}>
          <TouchableOpacity
            style={styles.flipButton}
            onPress={toggleCameraFacing}>
            <FlipHorizontal color="white" size={32} />
          </TouchableOpacity>
        </View>
      </CameraView>

      <View style={styles.bottomContainer}>
        <Text style={styles.label}>Person Name</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Enter name"
          editable={!saving}
        />

        <TouchableOpacity
          style={[styles.captureButton, saving && styles.disabledButton]}
          onPress={takePicture}
          disabled={saving}>
          {saving ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <Camera color="white" size={24} />
              <Text style={styles.captureText}>Capture & Save</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  message: {
    textAlign: 'center',
    paddingBottom: 10,
    color: '#fff',
  },
  camera: {
    flex: 1,
  },
  topContainer: {
    flex: 1,
    backgroundColor: 'transparent',
    padding: 20,
  },
  flipButton: {
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 12,
    borderRadius: 30,
  },
  bottomContainer: {
    backgroundColor: '#fff',
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  captureButton: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  disabledButton: {
    opacity: 0.6,
  },
  captureText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
