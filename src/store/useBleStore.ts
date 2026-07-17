import { create } from 'zustand';
import { BleManager, Device, BleError, Subscription } from 'react-native-ble-plx';
import { PermissionsAndroid, Platform } from 'react-native';
import base64 from 'react-native-base64';
import { useSessionRecorder } from './useSessionRecorder';

const SMART_PEN_NAME = 'SmartPen_BLE';
const SERVICE_UUID = '19B10000-E8F2-537E-4F6C-D104768A1214';
const CHARACTERISTIC_UUID = '19B10001-E8F2-537E-4F6C-D104768A1214';

export const bleManager = new BleManager();

type ConnectionStatus = 'Disconnected' | 'Scanning' | 'Connecting' | 'Connected';

interface BleState {
  status: ConnectionStatus;
  device: Device | null;
  pressure: number;
  tremor: number;
  interventions: number;
  connectAndStartListening: () => Promise<void>;
  disconnect: () => Promise<void>;
  resetInterventions: () => void;
}

// Persist the listener to unmount it appropriately
let monitorSubscription: Subscription | null = null;
let disconnectSubscription: Subscription | null = null;
// Track previous states internally to avoid double-counting interventions
let wasTriggered = false;

export const useBleStore = create<BleState>((set, get) => ({
  status: 'Disconnected',
  device: null,
  pressure: 0,
  tremor: 0,
  interventions: 0,

  resetInterventions: () => set({ interventions: 0 }),

  disconnect: async () => {
    const { device } = get();
    if (device) {
      await bleManager.cancelDeviceConnection(device.id);
    }
    if (monitorSubscription) monitorSubscription.remove();
    if (disconnectSubscription) disconnectSubscription.remove();
    set({ status: 'Disconnected', device: null, pressure: 0, tremor: 0 });
  },

  connectAndStartListening: async () => {
    set({ status: 'Scanning' });

    // Request Permissions
    if (Platform.OS === 'android' && Platform.Version >= 31) {
      const result = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      ]);
      if (result['android.permission.BLUETOOTH_SCAN'] !== 'granted') {
        console.warn('Bluetooth permissions denied');
        set({ status: 'Disconnected' });
        return;
      }
    }

    bleManager.startDeviceScan(null, null, async (error, scannedDevice) => {
      if (error) {
        console.warn(error);
        set({ status: 'Disconnected' });
        return;
      }

      if (scannedDevice && scannedDevice.name === SMART_PEN_NAME) {
        bleManager.stopDeviceScan();
        set({ status: 'Connecting', device: scannedDevice });

        try {
          const connectedDevice = await scannedDevice.connect();
          const deviceWithServices = await connectedDevice.discoverAllServicesAndCharacteristics();
          
          set({ status: 'Connected', device: deviceWithServices });

          // Handle unexpected disconnections
          disconnectSubscription = bleManager.onDeviceDisconnected(connectedDevice.id, () => {
            // If a session was being recorded, end it on disconnect.
            const recorder = useSessionRecorder.getState();
            if (recorder.isRecording) {
              recorder.stopSession();
            }
            set({ status: 'Disconnected', device: null, pressure: 0, tremor: 0 });
            if (monitorSubscription) monitorSubscription.remove();
          });

          // Start Monitoring
          monitorSubscription = deviceWithServices.monitorCharacteristicForService(
            SERVICE_UUID,
            CHARACTERISTIC_UUID,
            (monitorError: BleError | null, characteristic) => {
              if (monitorError || !characteristic?.value) return;

              // Parse Data (P:1500,T:8000)
              const decodedValue = base64.decode(characteristic.value);
              const match = decodedValue.match(/P:(\d+),T:(\d+)/);
              
              if (match) {
                const currentPressure = parseInt(match[1], 10);
                const currentTremor = parseInt(match[2], 10);
                
                // Intervention tracking logic
                const isTriggered = currentPressure > 3000 || currentTremor > 16000;
                // Feed sample into session recorder (if active).
                const recorder = useSessionRecorder.getState();
                if (recorder.isRecording) {
                  recorder.recordTick(currentPressure, currentTremor);
                }

                set((state) => {
                  let newInterventions = state.interventions;
                  if (isTriggered && !wasTriggered) {
                    newInterventions++; 
                  }
                  wasTriggered = isTriggered;
                  
                  return {
                    pressure: currentPressure,
                    tremor: currentTremor,
                    interventions: newInterventions
                  };
                });
              }
            }
          );
        } catch (connectionError) {
          console.warn('Connection failed:', connectionError);
          set({ status: 'Disconnected', device: null });
        }
      }
    });
  }
}));