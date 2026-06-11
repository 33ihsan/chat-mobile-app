import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  StatusBar as NativeStatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type ScreenName =
  | 'calls'
  | 'chats'
  | 'chatDetail'
  | 'contactInfo'
  | 'newMessage'
  | 'newCall'
  | 'editProfile'
  | 'settings'
  | 'chatSettings'
  | 'profile';
type ChatItem = {
  id: string;
  name: string;
  message: string;
  time: string;
  phone?: string;
  wallpaperColor?: string;
  conversationId?: string;
  otherUserId?: string;
};
type MessageItem = {
  id: string;
  text: string;
  fromMe: boolean;
  time: string;
};
type ApiMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  createdAt: string;
};
type ApiUser = {
  id: string;
  phone: string;
  name: string;
  about: string;
};
type UserProfile = {
  name: string;
  about: string;
  avatarUri?: string;
};
type CurrentUser = {
  id: string;
  phone: string;
  name: string;
  about: string;
};

const API_URL = 'http://10.0.2.2:4000';
const WS_URL = 'ws://10.0.2.2:4000';
const STORAGE_KEYS = {
  chats: 'local-chats',
  messages: 'local-messages',
  profile: 'local-profile',
  token: 'auth-token',
  user: 'auth-user',
};

const wallpaperOptions = [
  '#292929',
  '#1f3130',
  '#30283a',
  '#3a2f28',
  '#243045',
  '#273527',
];

const countryCallingCodes = [
  { code: '+90', country: 'Türkiye' },
  { code: '+1', country: 'ABD / Kanada' },
  { code: '+44', country: 'İngiltere' },
  { code: '+49', country: 'Almanya' },
  { code: '+33', country: 'Fransa' },
  { code: '+31', country: 'Hollanda' },
  { code: '+994', country: 'Azerbaycan' },
];

async function safeGetItem(key: string) {
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
}

async function safeSetItem(key: string, value: string) {
  try {
    await AsyncStorage.setItem(key, value);
  } catch {
    // Expo Go can briefly miss the native storage module after installing it.
  }
}

async function safeRemoveItem(key: string) {
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    // Keep logout usable even if storage is temporarily unavailable.
  }
}

function getContactPhone(chat: ChatItem) {
  const numericId = Number.parseInt(chat.id, 10) + 1;
  return chat.phone ?? `+90 532 100 00 ${numericId.toString().padStart(2, '0')}`;
}

function formatApiTime(dateText?: string) {
  if (!dateText) {
    return '';
  }

  const date = new Date(dateText);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return `${date.getHours().toString().padStart(2, '0')}:${date
    .getMinutes()
    .toString()
    .padStart(2, '0')}`;
}

function mapApiMessage(message: ApiMessage, currentUserId: string): MessageItem {
  return {
    id: message.id,
    text: message.text,
    fromMe: message.senderId === currentUserId,
    time: formatApiTime(message.createdAt),
  };
}

function AuthScreen({
  step,
  phone,
  code,
  name,
  error,
  onChangePhone,
  onChangeCode,
  onChangeName,
  onRequestCode,
  onVerifyCode,
  onBackToPhone,
}: {
  step: 'phone' | 'code';
  phone: string;
  code: string;
  name: string;
  error: string;
  onChangePhone: (value: string) => void;
  onChangeCode: (value: string) => void;
  onChangeName: (value: string) => void;
  onRequestCode: () => void;
  onVerifyCode: () => void;
  onBackToPhone: () => void;
}) {
  const initialCountryCode =
    countryCallingCodes.find((country) => phone.startsWith(country.code))?.code ?? '+90';
  const [selectedCountryCode, setSelectedCountryCode] = useState(initialCountryCode);
  const [countryListOpen, setCountryListOpen] = useState(false);
  const localPhoneValue = phone.startsWith(selectedCountryCode)
    ? phone.slice(selectedCountryCode.length)
    : phone.replace(/^\+\d+/, '');

  function updateLocalPhone(value: string) {
    const numericValue = value.replace(/[^\d]/g, '');
    onChangePhone(`${selectedCountryCode}${numericValue}`);
  }

  function selectCountryCode(code: string) {
    const numericValue = localPhoneValue.replace(/[^\d]/g, '');
    setSelectedCountryCode(code);
    setCountryListOpen(false);
    onChangePhone(`${code}${numericValue}`);
  }

  return (
    <View style={styles.authScreen}>
      <Text style={styles.authTitle}>sohbetler</Text>
      <Text style={styles.authSubtitle}>
        Telefon numaranla giriş yap. Geliştirme kodu: 123456
      </Text>

      {step === 'phone' ? (
        <>
          <TextInput
            style={styles.authInput}
            value={name}
            onChangeText={onChangeName}
            placeholder="İsim"
            placeholderTextColor="#8a8a8a"
          />

          <View style={styles.phoneInputRow}>
            <TouchableOpacity
              style={styles.countryCodeButton}
              onPress={() => setCountryListOpen((isOpen) => !isOpen)}
            >
              <Text style={styles.countryCodeText}>{selectedCountryCode}</Text>
              <Ionicons name="chevron-down" size={18} color="#292929" />
            </TouchableOpacity>

            <TextInput
              style={styles.phoneNumberInput}
              value={localPhoneValue}
              onChangeText={updateLocalPhone}
              placeholder="5xx xxx xx xx"
              placeholderTextColor="#8a8a8a"
              keyboardType="phone-pad"
            />
          </View>

          {countryListOpen ? (
            <View style={styles.countryCodeList}>
              {countryCallingCodes.map((country) => (
                <TouchableOpacity
                  key={country.code}
                  style={styles.countryCodeOption}
                  onPress={() => selectCountryCode(country.code)}
                >
                  <Text style={styles.countryCodeOptionCode}>{country.code}</Text>
                  <Text style={styles.countryCodeOptionCountry}>{country.country}</Text>
                  {country.code === selectedCountryCode ? (
                    <Ionicons name="checkmark" size={20} color="#ffffff" />
                  ) : null}
                </TouchableOpacity>
              ))}
            </View>
          ) : null}

          <TouchableOpacity style={styles.authButton} onPress={onRequestCode}>
            <Text style={styles.authButtonText}>kod al</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <Text style={styles.authPhoneText}>{phone}</Text>

          <TextInput
            style={styles.authInput}
            value={code}
            onChangeText={onChangeCode}
            placeholder="123456"
            placeholderTextColor="#8a8a8a"
            keyboardType="number-pad"
          />

          <TouchableOpacity style={styles.authButton} onPress={onVerifyCode}>
            <Text style={styles.authButtonText}>giriş yap</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.authSecondaryButton} onPress={onBackToPhone}>
            <Text style={styles.authSecondaryText}>numarayı değiştir</Text>
          </TouchableOpacity>
        </>
      )}

      {error ? <Text style={styles.authError}>{error}</Text> : null}
    </View>
  );
}

const initialChats: ChatItem[] = [
  {
    id: '0',
    name: 'Elif',
    message: 'Merhaba, musait misin?',
    time: '19:02',
  },
  {
    id: '1',
    name: 'Ahmet',
    message: 'Selam, nasilsin?',
    time: '18:42',
  },
  {
    id: '2',
    name: 'Ayşegül',
    message: 'Yarin goruselim mi?',
    time: '17:10',
  },
  {
    id: '3',
    name: 'Mehmet',
    message: 'Dosyayi gonderdim.',
    time: '15:28',
  },
  {
    id: '4',
    name: 'Zeynep',
    message: 'Tamam, haber veririm.',
    time: 'Dun',
  },
  {
    id: '5',
    name: 'Burak',
    message: 'Toplanti saat kacta?',
    time: 'Pazar',
  },
  {
    id: '6',
    name: 'Deniz',
    message: 'Fotograflari bekliyorum.',
    time: 'Cuma',
  },
  {
    id: '7',
    name: 'Cem',
    message: 'Konumu tekrar atar misin?',
    time: 'Persembe',
  },
  {
    id: '8',
    name: 'Merve',
    message: 'Ben birazdan cikiyorum.',
    time: 'Carsamba',
  },
  {
    id: '9',
    name: 'Okan',
    message: 'Sesli mesajini dinledim.',
    time: 'Sali',
  },
  {
    id: '10',
    name: 'Ece',
    message: 'Tesekkur ederim.',
    time: 'Pazartesi',
  },
];

const calls = [
  {
    id: '1',
    name: 'Ahmet',
    date: 'Bugun 18:42',
  },
  {
    id: '2',
    name: 'Ayşegül',
    date: 'Bugun 17:10',
  },
  {
    id: '3',
    name: 'Mehmet',
    date: 'Dun 15:28',
  },
  {
    id: '4',
    name: 'Zeynep',
    date: 'Pazar',
  },
  {
    id: '5',
    name: 'Burak',
    date: 'Cuma',
  },
  {
    id: '6',
    name: 'Deniz',
    date: 'Persembe',
  },
  {
    id: '7',
    name: 'Merve',
    date: 'Carsamba',
  },
];

export default function App() {
  const [activeScreen, setActiveScreen] = useState<ScreenName>('chats');
  const [selectedChat, setSelectedChat] = useState<ChatItem | null>(null);
  const [messageDraft, setMessageDraft] = useState('');
  const [chatList, setChatList] = useState<ChatItem[]>(initialChats);
  const [profile, setProfile] = useState<UserProfile>({
    name: 'ihsan',
    about: 'Merhaba, ben uygulamayi kullaniyorum.',
    avatarUri: undefined,
  });
  const [profileDraft, setProfileDraft] = useState<UserProfile>(profile);
  const [storageReady, setStorageReady] = useState(false);
  const [authStep, setAuthStep] = useState<'phone' | 'code'>('phone');
  const [authPhone, setAuthPhone] = useState('+90');
  const [authCode, setAuthCode] = useState('');
  const [authName, setAuthName] = useState('ihsan');
  const [authError, setAuthError] = useState('');
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [contactPhoneQuery, setContactPhoneQuery] = useState('');
  const [contactSearchError, setContactSearchError] = useState('');
  const wsRef = useRef<WebSocket | null>(null);
  const [messagesByChat, setMessagesByChat] = useState<Record<string, MessageItem[]>>({
    '0': [
      { id: '0-1', text: 'Merhaba, musait misin?', fromMe: false, time: '19:02' },
      { id: '0-2', text: 'Evet, buradayim.', fromMe: true, time: '19:03' },
    ],
    '1': [
      { id: '1-1', text: 'Selam, nasilsin?', fromMe: false, time: '18:42' },
      { id: '1-2', text: 'Iyiyim, sen nasilsin?', fromMe: true, time: '18:43' },
    ],
    '2': [
      { id: '2-1', text: 'Yarin goruselim mi?', fromMe: false, time: '17:10' },
    ],
  });

  useEffect(() => {
    NativeStatusBar.setHidden(true, 'none');
  }, []);

  useEffect(() => {
    async function loadLocalData() {
      try {
        const [savedChats, savedMessages, savedProfile, savedToken, savedUser] = await Promise.all([
          safeGetItem(STORAGE_KEYS.chats),
          safeGetItem(STORAGE_KEYS.messages),
          safeGetItem(STORAGE_KEYS.profile),
          safeGetItem(STORAGE_KEYS.token),
          safeGetItem(STORAGE_KEYS.user),
        ]);

        if (savedChats) {
          setChatList(JSON.parse(savedChats));
        }

        if (savedMessages) {
          setMessagesByChat(JSON.parse(savedMessages));
        }

        if (savedProfile) {
          const nextProfile = JSON.parse(savedProfile);
          setProfile(nextProfile);
          setProfileDraft(nextProfile);
        }

        if (savedToken && savedUser) {
          setAuthToken(savedToken);
          setCurrentUser(JSON.parse(savedUser));
        }
      } finally {
        setStorageReady(true);
      }
    }

    loadLocalData();
  }, []);

  useEffect(() => {
    if (storageReady) {
      safeSetItem(STORAGE_KEYS.chats, JSON.stringify(chatList));
    }
  }, [chatList, storageReady]);

  useEffect(() => {
    if (storageReady) {
      safeSetItem(STORAGE_KEYS.messages, JSON.stringify(messagesByChat));
    }
  }, [messagesByChat, storageReady]);

  useEffect(() => {
    if (storageReady) {
      safeSetItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    }
  }, [profile, storageReady]);

  useEffect(() => {
    if (storageReady && authToken) {
      safeSetItem(STORAGE_KEYS.token, authToken);
    }
  }, [authToken, storageReady]);

  useEffect(() => {
    if (storageReady && currentUser) {
      safeSetItem(STORAGE_KEYS.user, JSON.stringify(currentUser));
    }
  }, [currentUser, storageReady]);

  useEffect(() => {
    if (!authToken || !currentUser) {
      return;
    }

    loadBackendConversations();
  }, [authToken, currentUser]);

  useEffect(() => {
    if (!authToken || !currentUser) {
      return;
    }

    const socket = new WebSocket(WS_URL);
    wsRef.current = socket;

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.event === 'message:new') {
          appendApiMessage(data.payload.message);
        }
      } catch {
        // Ignore malformed development socket messages.
      }
    };

    return () => {
      socket.close();
      wsRef.current = null;
    };
  }, [authToken, currentUser]);

  function openChat(chat: ChatItem) {
    setSelectedChat(chat);
    setMessageDraft('');
    setActiveScreen('chatDetail');

    if (chat.conversationId) {
      loadBackendMessages(chat);
    }
  }

  async function apiRequest(path: string, options: RequestInit = {}) {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...(options.headers ?? {}),
      },
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error ?? 'İşlem başarısız.');
    }

    return data;
  }

  function appendApiMessage(message: ApiMessage) {
    if (!currentUser) {
      return;
    }

    const mappedMessage = mapApiMessage(message, currentUser.id);

    setMessagesByChat((currentMessages) => {
      const existingMessages = currentMessages[message.conversationId] ?? [];

      if (existingMessages.some((item) => item.id === mappedMessage.id)) {
        return currentMessages;
      }

      return {
        ...currentMessages,
        [message.conversationId]: [...existingMessages, mappedMessage],
      };
    });

    setChatList((currentChats) =>
      currentChats.map((chat) =>
        chat.conversationId === message.conversationId
          ? {
              ...chat,
              message: message.text,
              time: formatApiTime(message.createdAt),
            }
          : chat,
      ),
    );
    setSelectedChat((currentChat) =>
      currentChat?.conversationId === message.conversationId
        ? {
            ...currentChat,
            message: message.text,
            time: formatApiTime(message.createdAt),
          }
        : currentChat,
    );
  }

  async function loadBackendConversations() {
    if (!currentUser) {
      return;
    }

    try {
      const data = await apiRequest('/conversations');
      const backendChats: ChatItem[] = data.conversations
        .filter((conversation: any) => conversation.otherUser)
        .map((conversation: any) => ({
          id: conversation.id,
          conversationId: conversation.id,
          otherUserId: conversation.otherUser.id,
          name: conversation.otherUser.name,
          phone: conversation.otherUser.phone,
          message: conversation.lastMessage?.text ?? 'Henüz mesaj yok.',
          time: formatApiTime(conversation.lastMessage?.createdAt),
        }));

      if (backendChats.length > 0) {
        setChatList(backendChats);
      }
    } catch {
      // API kapalıysa yerel prototip listesi ekranda kalır.
    }
  }

  async function loadBackendMessages(chat: ChatItem) {
    if (!chat.conversationId || !currentUser) {
      return;
    }

    try {
      const data = await apiRequest(`/conversations/${chat.conversationId}/messages`);
      setMessagesByChat((currentMessages) => ({
        ...currentMessages,
        [chat.conversationId as string]: data.messages.map((message: ApiMessage) =>
          mapApiMessage(message, currentUser.id),
        ),
      }));
    } catch {
      // Sohbet mesajları alınamazsa mevcut ekran korunur.
    }
  }

  async function startBackendConversation(user: ApiUser) {
    setContactSearchError('');

    try {
      const data = await apiRequest('/conversations/direct', {
        method: 'POST',
        body: JSON.stringify({ otherUserId: user.id }),
      });
      const chat: ChatItem = {
        id: data.conversation.id,
        conversationId: data.conversation.id,
        otherUserId: user.id,
        name: user.name,
        phone: user.phone,
        message: 'Henüz mesaj yok.',
        time: '',
      };

      setChatList((currentChats) => {
        const exists = currentChats.some((item) => item.conversationId === chat.conversationId);
        return exists ? currentChats : [chat, ...currentChats];
      });
      openChat(chat);
    } catch (error) {
      setContactSearchError(error instanceof Error ? error.message : 'Sohbet açılamadı.');
    }
  }

  async function findRegisteredContact() {
    const phone = contactPhoneQuery.trim();

    if (!phone) {
      setContactSearchError('Telefon numarası gir.');
      return;
    }

    setContactSearchError('');

    try {
      const data = await apiRequest('/contacts/find', {
        method: 'POST',
        body: JSON.stringify({ phone }),
      });

      if (data.user.id === currentUser?.id) {
        setContactSearchError('Kendi numaranla sohbet başlatamazsın.');
        return;
      }

      await startBackendConversation(data.user);
    } catch (error) {
      setContactSearchError(error instanceof Error ? error.message : 'Numara bulunamadı.');
    }
  }

  async function sendMessage() {
    const cleanMessage = messageDraft.trim();

    if (!selectedChat || cleanMessage.length === 0) {
      return;
    }

    if (selectedChat.conversationId) {
      try {
        const data = await apiRequest(`/conversations/${selectedChat.conversationId}/messages`, {
          method: 'POST',
          body: JSON.stringify({ text: cleanMessage }),
        });

        appendApiMessage(data.message);
        setMessageDraft('');
      } catch {
        setMessageDraft(cleanMessage);
      }

      return;
    }

    const now = new Date();
    const time = `${now.getHours().toString().padStart(2, '0')}:${now
      .getMinutes()
      .toString()
      .padStart(2, '0')}`;

    const newMessage: MessageItem = {
      id: `${selectedChat.id}-${Date.now()}`,
      text: cleanMessage,
      fromMe: true,
      time,
    };

    setMessagesByChat((currentMessages) => ({
      ...currentMessages,
      [selectedChat.id]: [...(currentMessages[selectedChat.id] ?? []), newMessage],
    }));
    setChatList((currentChats) =>
      currentChats.map((chat) =>
        chat.id === selectedChat.id
          ? { ...chat, message: cleanMessage, time }
          : chat,
      ),
    );
    setSelectedChat((currentChat) =>
      currentChat ? { ...currentChat, message: cleanMessage, time } : currentChat,
    );
    setMessageDraft('');
  }

  function openEditProfile() {
    setProfileDraft(profile);
    setActiveScreen('editProfile');
  }

  function saveProfile() {
    const cleanName = profileDraft.name.trim();

    if (cleanName.length === 0) {
      return;
    }

    setProfile({
      name: cleanName,
      about: profileDraft.about.trim() || 'Merhaba, ben uygulamayi kullaniyorum.',
      avatarUri: profileDraft.avatarUri,
    });
    setActiveScreen('profile');
  }

  function updateSelectedChatWallpaper(color: string) {
    if (!selectedChat) {
      return;
    }

    setChatList((currentChats) =>
      currentChats.map((chat) =>
        chat.id === selectedChat.id ? { ...chat, wallpaperColor: color } : chat,
      ),
    );
    setSelectedChat((currentChat) =>
      currentChat ? { ...currentChat, wallpaperColor: color } : currentChat,
    );
  }

  async function requestAuthCode() {
    setAuthError('');

    try {
      const response = await fetch(`${API_URL}/auth/request-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: authPhone }),
      });
      const data = await response.json();

      if (!response.ok) {
        setAuthError(data.error ?? 'Kod gönderilemedi.');
        return;
      }

      setAuthCode('123456');
      setAuthStep('code');
    } catch {
      setAuthError('API sunucusuna bağlanılamadı. Önce api klasöründe npm run dev çalıştır.');
    }
  }

  async function verifyAuthCode() {
    setAuthError('');

    try {
      const response = await fetch(`${API_URL}/auth/verify-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: authPhone,
          code: authCode,
          name: authName,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        setAuthError(data.error ?? 'Giriş yapılamadı.');
        return;
      }

      setAuthToken(data.token);
      setCurrentUser(data.user);
      setProfile((currentProfile) => ({
        ...currentProfile,
        name: data.user.name,
      }));
    } catch {
      setAuthError('API sunucusuna bağlanılamadı.');
    }
  }

  async function handleLogout() {
    wsRef.current?.close();
    wsRef.current = null;

    await Promise.all([
      safeRemoveItem(STORAGE_KEYS.token),
      safeRemoveItem(STORAGE_KEYS.user),
    ]);

    setAuthToken(null);
    setCurrentUser(null);
    setSelectedChat(null);
    setContactPhoneQuery('');
    setContactSearchError('');
    setAuthCode('');
    setAuthError('');
    setAuthStep('phone');
    setActiveScreen('chats');
  }

  async function pickProfilePhoto() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (!result.canceled) {
      setProfileDraft((currentProfile) => ({
        ...currentProfile,
        avatarUri: result.assets[0].uri,
      }));
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      <View style={styles.appFrame}>
        {!currentUser && (
          <AuthScreen
            step={authStep}
            phone={authPhone}
            code={authCode}
            name={authName}
            error={authError}
            onChangePhone={setAuthPhone}
            onChangeCode={setAuthCode}
            onChangeName={setAuthName}
            onRequestCode={requestAuthCode}
            onVerifyCode={verifyAuthCode}
            onBackToPhone={() => setAuthStep('phone')}
          />
        )}
        {currentUser && (
          <>
        {activeScreen === 'chats' && (
          <ChatsScreen
            chats={chatList}
            onSelectChat={openChat}
            onNewMessage={() => setActiveScreen('newMessage')}
          />
        )}
        {activeScreen === 'chatDetail' && selectedChat && (
          <ChatDetailScreen
            chat={selectedChat}
            messages={messagesByChat[selectedChat.id] ?? []}
            messageDraft={messageDraft}
            onChangeMessage={setMessageDraft}
            onBack={() => setActiveScreen('chats')}
            onOpenContactInfo={() => setActiveScreen('contactInfo')}
            onSend={sendMessage}
          />
        )}
        {activeScreen === 'contactInfo' && selectedChat && (
          <ContactInfoScreen
            chat={selectedChat}
            onBack={() => setActiveScreen('chatDetail')}
            onChangeWallpaper={updateSelectedChatWallpaper}
          />
        )}
        {activeScreen === 'newMessage' && (
          <ContactPickerScreen
            mode="message"
            contacts={chatList}
            phoneQuery={contactPhoneQuery}
            error={contactSearchError}
            onChangePhoneQuery={setContactPhoneQuery}
            onFindRegisteredContact={findRegisteredContact}
            onBack={() => setActiveScreen('chats')}
            onSelectContact={openChat}
          />
        )}
        {activeScreen === 'newCall' && (
          <ContactPickerScreen
            mode="call"
            contacts={chatList}
            phoneQuery={contactPhoneQuery}
            error={contactSearchError}
            onChangePhoneQuery={setContactPhoneQuery}
            onFindRegisteredContact={findRegisteredContact}
            onBack={() => setActiveScreen('calls')}
            onSelectContact={(chat) => {
              setSelectedChat(chat);
              setActiveScreen('contactInfo');
            }}
          />
        )}
        {activeScreen === 'calls' && (
          <CallsScreen onNewCall={() => setActiveScreen('newCall')} />
        )}
        {activeScreen === 'profile' && (
          <ProfileScreen
            profile={profile}
            onEditProfile={openEditProfile}
            onOpenSettings={() => setActiveScreen('settings')}
            onOpenChatSettings={() => setActiveScreen('chatSettings')}
            onLogout={handleLogout}
          />
        )}
        {activeScreen === 'settings' && (
          <SettingsScreen currentUser={currentUser} onBack={() => setActiveScreen('profile')} />
        )}
        {activeScreen === 'chatSettings' && (
          <ChatSettingsScreen onBack={() => setActiveScreen('profile')} />
        )}
        {activeScreen === 'editProfile' && (
          <EditProfileScreen
            profileDraft={profileDraft}
            onChangeProfile={setProfileDraft}
            onPickPhoto={pickProfilePhoto}
            onBack={() => setActiveScreen('profile')}
            onSave={saveProfile}
          />
        )}

        {activeScreen !== 'chatDetail' &&
          activeScreen !== 'contactInfo' &&
          activeScreen !== 'newMessage' &&
          activeScreen !== 'newCall' &&
          activeScreen !== 'editProfile' &&
          activeScreen !== 'settings' &&
          activeScreen !== 'chatSettings' && (
          <View style={styles.bottomBar}>
            <TouchableOpacity
              style={styles.navButton}
              onPress={() => setActiveScreen('calls')}
            >
              <Ionicons name="call" size={42} color="#ffffff" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.navButton}
              onPress={() => setActiveScreen('chats')}
            >
              <Ionicons name="chatbubbles" size={58} color="#ffffff" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.navButton}
              onPress={() => setActiveScreen('profile')}
            >
              <Ionicons name="person-circle-outline" size={58} color="#ffffff" />
            </TouchableOpacity>
          </View>
        )}
          </>
        )}
      </View>
    </View>
  );
}

function ChatsScreen({
  chats,
  onSelectChat,
  onNewMessage,
}: {
  chats: ChatItem[];
  onSelectChat: (chat: ChatItem) => void;
  onNewMessage: () => void;
}) {
  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>sohbetler</Text>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={24} color="#3f3f3f" />
          <TextInput
            style={styles.searchInput}
            placeholder="Ara"
            placeholderTextColor="#3f3f3f"
          />
        </View>
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {chats.map((chat, index) => (
          <TouchableOpacity
            key={chat.id}
            style={[styles.chatRow, index === 0 && styles.firstChatRow]}
            onPress={() => onSelectChat(chat)}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{chat.name[0]}</Text>
            </View>

            <View style={styles.chatInfo}>
              <View style={styles.chatTopRow}>
                <Text style={styles.chatName}>{chat.name}</Text>
                <Text style={styles.chatTime}>{chat.time}</Text>
              </View>
              <Text style={styles.chatMessage}>{chat.message}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <TouchableOpacity style={styles.floatingActionButton} onPress={onNewMessage}>
        <Ionicons name="create" size={30} color="#292929" />
      </TouchableOpacity>
    </View>
  );
}

function ChatDetailScreen({
  chat,
  messages,
  messageDraft,
  onChangeMessage,
  onBack,
  onOpenContactInfo,
  onSend,
}: {
  chat: ChatItem;
  messages: MessageItem[];
  messageDraft: string;
  onChangeMessage: (text: string) => void;
  onBack: () => void;
  onOpenContactInfo: () => void;
  onSend: () => void;
}) {
  return (
    <KeyboardAvoidingView
      style={styles.chatDetailScreen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.chatDetailHeader}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Ionicons name="chevron-back" size={30} color="#ffffff" />
        </TouchableOpacity>

        <View style={styles.detailAvatar}>
          <Text style={styles.detailAvatarText}>{chat.name[0]}</Text>
        </View>

        <TouchableOpacity style={styles.detailHeaderText} onPress={onOpenContactInfo}>
          <Text style={styles.detailName}>{chat.name}</Text>
          <Text style={styles.detailStatus}>çevrimiçi</Text>
        </TouchableOpacity>

        <View style={styles.detailActions}>
          <TouchableOpacity style={styles.detailActionButton}>
            <Ionicons name="call" size={22} color="#ffffff" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.detailActionButton}>
            <Ionicons name="videocam" size={24} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={[
          styles.messagesList,
          { backgroundColor: chat.wallpaperColor ?? '#292929' },
        ]}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((message) => (
          <View
            key={message.id}
            style={[
              styles.messageBubble,
              message.fromMe ? styles.myMessageBubble : styles.theirMessageBubble,
            ]}
          >
            <Text style={styles.messageText}>{message.text}</Text>
            <Text style={styles.messageTime}>{message.time}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.messageComposer}>
        <TextInput
          style={styles.messageInput}
          value={messageDraft}
          onChangeText={onChangeMessage}
          placeholder="Mesaj yaz"
          placeholderTextColor="#8a8a8a"
        />

        <TouchableOpacity style={styles.sendButton} onPress={onSend}>
          <Ionicons name="send" size={22} color="#292929" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

function ContactInfoScreen({
  chat,
  onBack,
  onChangeWallpaper,
}: {
  chat: ChatItem;
  onBack: () => void;
  onChangeWallpaper: (color: string) => void;
}) {
  return (
    <View style={styles.contactInfoScreen}>
      <View style={styles.contactInfoHeader}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Ionicons name="chevron-back" size={30} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.contactInfoTitle}>kişi bilgileri</Text>
      </View>

      <View style={styles.contactProfileArea}>
        <View style={styles.contactLargeAvatar}>
          <Text style={styles.contactLargeAvatarText}>{chat.name[0]}</Text>
        </View>

        <Text style={styles.contactName}>{chat.name}</Text>
        <Text style={styles.contactStatus}>çevrimiçi</Text>
      </View>

      <View style={styles.contactActions}>
        <TouchableOpacity style={styles.contactActionItem}>
          <Ionicons name="call" size={28} color="#ffffff" />
          <Text style={styles.contactActionText}>ara</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.contactActionItem}>
          <Ionicons name="videocam" size={30} color="#ffffff" />
          <Text style={styles.contactActionText}>facetime</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.contactActionItem}>
          <Ionicons name="chatbubble" size={27} color="#ffffff" />
          <Text style={styles.contactActionText}>mesaj</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.contactInfoMenu}>
        <View style={styles.contactInfoRow}>
          <Text style={styles.contactInfoLabel}>telefon numarası</Text>
          <Text style={styles.contactInfoValue}>{getContactPhone(chat)}</Text>
        </View>

        <View style={styles.contactInfoRow}>
          <Text style={styles.contactInfoLabel}>son mesaj</Text>
          <Text style={styles.contactInfoValue}>{chat.message}</Text>
        </View>

        <View style={styles.contactInfoRow}>
          <Text style={styles.contactInfoLabel}>son görülme</Text>
          <Text style={styles.contactInfoValue}>{chat.time}</Text>
        </View>

        <View style={styles.wallpaperRow}>
          <Text style={styles.contactInfoLabel}>duvar kağıdı</Text>
          <Text style={styles.contactInfoValue}>Bu sohbete özel arka plan seç.</Text>

          <View style={styles.wallpaperOptions}>
            {wallpaperOptions.map((color) => (
              <TouchableOpacity
                key={color}
                style={[
                  styles.wallpaperOption,
                  { backgroundColor: color },
                  chat.wallpaperColor === color && styles.selectedWallpaperOption,
                ]}
                onPress={() => onChangeWallpaper(color)}
              />
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

function CallsScreen({ onNewCall }: { onNewCall: () => void }) {
  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>aramalar</Text>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={24} color="#3f3f3f" />
          <TextInput
            style={styles.searchInput}
            placeholder="Ara"
            placeholderTextColor="#3f3f3f"
          />
        </View>
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {calls.map((call, index) => (
          <TouchableOpacity
            key={call.id}
            style={[styles.callRow, index === 0 && styles.firstChatRow]}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{call.name[0]}</Text>
            </View>

            <View style={styles.callInfo}>
              <Text style={styles.chatName}>{call.name}</Text>
              <Text style={styles.chatMessage}>{call.date}</Text>
            </View>

            <TouchableOpacity style={styles.callActionButton}>
              <Ionicons name="call" size={24} color="#ffffff" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.callActionButton}>
              <Ionicons name="chatbubble" size={24} color="#ffffff" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.callActionButton}>
              <Ionicons name="videocam" size={24} color="#ffffff" />
            </TouchableOpacity>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <TouchableOpacity style={styles.floatingActionButton} onPress={onNewCall}>
        <Ionicons name="call" size={30} color="#292929" />
      </TouchableOpacity>
    </View>
  );
}

function ContactPickerScreen({
  mode,
  contacts,
  phoneQuery,
  error,
  onChangePhoneQuery,
  onFindRegisteredContact,
  onBack,
  onSelectContact,
}: {
  mode: 'message' | 'call';
  contacts: ChatItem[];
  phoneQuery: string;
  error: string;
  onChangePhoneQuery: (value: string) => void;
  onFindRegisteredContact: () => void;
  onBack: () => void;
  onSelectContact: (chat: ChatItem) => void;
}) {
  const isMessageMode = mode === 'message';

  return (
    <View style={styles.contactPickerScreen}>
      <View style={styles.contactPickerHeader}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Ionicons name="chevron-back" size={30} color="#ffffff" />
        </TouchableOpacity>

        <Text style={styles.contactPickerTitle}>
          {isMessageMode ? 'yeni mesaj' : 'arama ekle'}
        </Text>
      </View>

      <ScrollView
        style={styles.contactPickerList}
        contentContainerStyle={styles.contactPickerContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.registeredSearchBox}>
          <Text style={styles.registeredSearchTitle}>kayıtlı numara bul</Text>
          <View style={styles.registeredSearchRow}>
            <TextInput
              style={styles.registeredSearchInput}
              value={phoneQuery}
              onChangeText={onChangePhoneQuery}
              placeholder="+90 5xx xxx xx xx"
              placeholderTextColor="#8a8a8a"
              keyboardType="phone-pad"
            />

            <TouchableOpacity
              style={styles.registeredSearchButton}
              onPress={onFindRegisteredContact}
            >
              <Text style={styles.registeredSearchButtonText}>bul</Text>
            </TouchableOpacity>
          </View>

          {error ? <Text style={styles.registeredSearchError}>{error}</Text> : null}
        </View>

        <TouchableOpacity style={styles.groupActionRow}>
          <View style={styles.groupActionIcon}>
            <Ionicons
              name={isMessageMode ? 'people' : 'videocam'}
              size={26}
              color="#ffffff"
            />
          </View>

          <View style={styles.groupActionTextWrap}>
            <Text style={styles.groupActionTitle}>
              {isMessageMode ? 'grup oluştur' : 'grup araması oluştur'}
            </Text>
            <Text style={styles.groupActionSubtitle}>
              {isMessageMode
                ? 'Birden fazla kişiye mesaj gönder'
                : 'Birden fazla kişiyle arama başlat'}
            </Text>
          </View>
        </TouchableOpacity>

        {contacts.map((chat, index) => (
          <TouchableOpacity
            key={chat.id}
            style={[styles.pickerContactRow, index === 0 && styles.firstChatRow]}
            onPress={() => onSelectContact(chat)}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{chat.name[0]}</Text>
            </View>

            <View style={styles.pickerContactInfo}>
              <Text style={styles.chatName}>{chat.name}</Text>
              <Text style={styles.chatMessage}>
                {isMessageMode ? 'Mesaj gönder' : 'Arama başlat'}
              </Text>
            </View>

            <View style={styles.pickerContactAction}>
              <Ionicons
                name={isMessageMode ? 'chatbubble' : 'call'}
                size={22}
                color="#ffffff"
              />
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

function ProfileScreen({
  profile,
  onEditProfile,
  onOpenSettings,
  onOpenChatSettings,
  onLogout,
}: {
  profile: UserProfile;
  onEditProfile: () => void;
  onOpenSettings: () => void;
  onOpenChatSettings: () => void;
  onLogout: () => void;
}) {
  const menuItems = [
    {
      id: 'contacts',
      title: 'kişiler',
      icon: 'people',
    },
    {
      id: 'settings',
      title: 'ayarlar',
      icon: 'settings',
    },
    {
      id: 'chats',
      title: 'sohbetler',
      icon: 'chatbubbles',
    },
  ] as const;

  return (
    <View style={styles.profileScreen}>
      <View style={styles.profileTop}>
        <View style={styles.profilePhoto}>
          <View style={styles.profilePhotoMedia}>
            {profile.avatarUri ? (
              <Image source={{ uri: profile.avatarUri }} style={styles.profilePhotoImage} />
            ) : (
              <Ionicons name="person" size={78} color="#ffffff" />
            )}
          </View>

          <TouchableOpacity style={styles.editProfileButton} onPress={onEditProfile}>
            <Ionicons name="pencil" size={18} color="#292929" />
          </TouchableOpacity>
        </View>

        <Text style={styles.profileName}>{profile.name}</Text>
        <Text style={styles.profileAbout}>{profile.about}</Text>
      </View>

      <View style={styles.profileMenu}>
        {menuItems.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.profileMenuItem}
            onPress={
              item.id === 'settings'
                ? onOpenSettings
                : item.id === 'chats'
                  ? onOpenChatSettings
                  : undefined
            }
          >
            <View style={styles.profileMenuIcon}>
              <Ionicons name={item.icon} size={24} color="#ffffff" />
            </View>

            <Text style={styles.profileMenuText}>{item.title}</Text>

            <Ionicons name="chevron-forward" size={24} color="#cfcfcf" />
          </TouchableOpacity>
        ))}

        <TouchableOpacity style={[styles.profileMenuItem, styles.logoutMenuItem]} onPress={onLogout}>
          <View style={[styles.profileMenuIcon, styles.logoutMenuIcon]}>
            <Ionicons name="log-out" size={24} color="#ff6b6b" />
          </View>

          <Text style={[styles.profileMenuText, styles.logoutMenuText]}>çıkış yap</Text>

          <Ionicons name="chevron-forward" size={24} color="#ff8a8a" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function SettingsScreen({
  currentUser,
  onBack,
}: {
  currentUser: CurrentUser | null;
  onBack: () => void;
}) {
  const settingsItems = [
    { id: 'privacy', title: 'gizlilik', subtitle: 'son görülme, profil fotoğrafı' },
    { id: 'notifications', title: 'bildirimler', subtitle: 'mesaj ve arama sesleri' },
    { id: 'account', title: 'hesap', subtitle: 'numara, güvenlik, cihazlar' },
    { id: 'storage', title: 'depolama', subtitle: 'medya ve veri kullanımı' },
  ];

  return (
    <View style={styles.settingsScreen}>
      <View style={styles.contactPickerHeader}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Ionicons name="chevron-back" size={30} color="#ffffff" />
        </TouchableOpacity>

        <Text style={styles.contactPickerTitle}>ayarlar</Text>
      </View>

      <ScrollView style={styles.settingsList} showsVerticalScrollIndicator={false}>
        <View style={styles.registeredPhoneBox}>
          <View style={styles.profileMenuIcon}>
            <Ionicons name="call" size={23} color="#ffffff" />
          </View>

          <View style={styles.settingsTextWrap}>
            <Text style={styles.profileMenuText}>kayıtlı numara</Text>
            <Text style={styles.settingsSubtitle}>
              {currentUser?.phone || 'numara bulunamadı'}
            </Text>
          </View>
        </View>

        {settingsItems.map((item) => (
          <TouchableOpacity key={item.id} style={styles.settingsRow}>
            <View style={styles.profileMenuIcon}>
              <Ionicons name="settings" size={23} color="#ffffff" />
            </View>

            <View style={styles.settingsTextWrap}>
              <Text style={styles.profileMenuText}>{item.title}</Text>
              <Text style={styles.settingsSubtitle}>{item.subtitle}</Text>
            </View>

            <Ionicons name="chevron-forward" size={22} color="#cfcfcf" />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

function ChatSettingsScreen({ onBack }: { onBack: () => void }) {
  const chatSettings = [
    { id: 'wallpaper', title: 'duvar kağıdı', subtitle: 'sohbet arka planlarını özelleştir' },
    { id: 'backup', title: 'yedekleme', subtitle: 'mesajları yerel hafızada sakla' },
    { id: 'archive', title: 'arşivlenen sohbetler', subtitle: 'gizlenen konuşmaları yönet' },
    { id: 'font', title: 'yazı boyutu', subtitle: 'mesaj metinlerini ayarla' },
  ];

  return (
    <View style={styles.settingsScreen}>
      <View style={styles.contactPickerHeader}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Ionicons name="chevron-back" size={30} color="#ffffff" />
        </TouchableOpacity>

        <Text style={styles.contactPickerTitle}>sohbetler</Text>
      </View>

      <ScrollView style={styles.settingsList} showsVerticalScrollIndicator={false}>
        {chatSettings.map((item) => (
          <TouchableOpacity key={item.id} style={styles.settingsRow}>
            <View style={styles.profileMenuIcon}>
              <Ionicons name="chatbubbles" size={23} color="#ffffff" />
            </View>

            <View style={styles.settingsTextWrap}>
              <Text style={styles.profileMenuText}>{item.title}</Text>
              <Text style={styles.settingsSubtitle}>{item.subtitle}</Text>
            </View>

            <Ionicons name="chevron-forward" size={22} color="#cfcfcf" />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

function EditProfileScreen({
  profileDraft,
  onChangeProfile,
  onPickPhoto,
  onBack,
  onSave,
}: {
  profileDraft: UserProfile;
  onChangeProfile: (profile: UserProfile) => void;
  onPickPhoto: () => void;
  onBack: () => void;
  onSave: () => void;
}) {
  return (
    <View style={styles.editProfileScreen}>
      <View style={styles.contactPickerHeader}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Ionicons name="chevron-back" size={30} color="#ffffff" />
        </TouchableOpacity>

        <Text style={styles.contactPickerTitle}>profili düzenle</Text>
      </View>

      <View style={styles.editProfileContent}>
        <TouchableOpacity style={styles.profilePhoto} onPress={onPickPhoto}>
          <View style={styles.profilePhotoMedia}>
            {profileDraft.avatarUri ? (
              <Image source={{ uri: profileDraft.avatarUri }} style={styles.profilePhotoImage} />
            ) : (
              <Ionicons name="person" size={78} color="#ffffff" />
            )}
          </View>

          <View style={styles.editPhotoBadge}>
            <Ionicons name="camera" size={18} color="#292929" />
          </View>
        </TouchableOpacity>

        <Text style={styles.photoHint}>fotoğraf ekle / değiştir</Text>

        <View style={styles.editField}>
          <Text style={styles.editLabel}>isim</Text>
          <TextInput
            style={styles.editInput}
            value={profileDraft.name}
            onChangeText={(name) => onChangeProfile({ ...profileDraft, name })}
            placeholder="İsim"
            placeholderTextColor="#8a8a8a"
          />
        </View>

        <View style={styles.editField}>
          <Text style={styles.editLabel}>durum</Text>
          <TextInput
            style={[styles.editInput, styles.editAboutInput]}
            value={profileDraft.about}
            onChangeText={(about) => onChangeProfile({ ...profileDraft, about })}
            placeholder="Durum yazısı"
            placeholderTextColor="#8a8a8a"
            multiline
          />
        </View>

        <TouchableOpacity style={styles.saveProfileButton} onPress={onSave}>
          <Text style={styles.saveProfileText}>kaydet</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#292929',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appFrame: {
    width: '100%',
    height: '100%',
    backgroundColor: '#292929',
    borderColor: '#050505',
    borderWidth: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  authScreen: {
    flex: 1,
    backgroundColor: '#292929',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  authTitle: {
    color: '#ffffff',
    fontSize: 40,
    fontWeight: '900',
    fontFamily: 'serif',
    textAlign: 'center',
    marginBottom: 12,
  },
  authSubtitle: {
    color: '#cfcfcf',
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 28,
  },
  authInput: {
    height: 52,
    borderRadius: 16,
    backgroundColor: '#d2d4d3',
    color: '#202020',
    fontSize: 17,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  countryCodeButton: {
    width: 92,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#d2d4d3',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  countryCodeText: {
    color: '#202020',
    fontSize: 17,
    fontWeight: '800',
  },
  phoneNumberInput: {
    flex: 1,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#d2d4d3',
    color: '#202020',
    fontSize: 17,
    paddingHorizontal: 16,
  },
  countryCodeList: {
    borderRadius: 16,
    backgroundColor: '#3f3f3f',
    borderColor: '#595959',
    borderWidth: 1,
    overflow: 'hidden',
    marginTop: -6,
    marginBottom: 14,
  },
  countryCodeOption: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    borderBottomColor: '#595959',
    borderBottomWidth: 1,
  },
  countryCodeOptionCode: {
    width: 62,
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
  },
  countryCodeOptionCountry: {
    flex: 1,
    color: '#d2d4d3',
    fontSize: 14,
    fontWeight: '700',
  },
  authButton: {
    height: 52,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  authButtonText: {
    color: '#292929',
    fontSize: 20,
    fontWeight: '900',
    fontFamily: 'serif',
  },
  authSecondaryButton: {
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  authSecondaryText: {
    color: '#d2d4d3',
    fontSize: 15,
    fontWeight: '700',
  },
  authPhoneText: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 14,
  },
  authError: {
    color: '#ffb3b3',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 16,
  },
  screen: {
    flex: 1,
    backgroundColor: '#292929',
  },
  header: {
    height: 142,
    backgroundColor: '#3f3f3f',
    borderBottomLeftRadius: 42,
    borderBottomRightRadius: 42,
    borderColor: '#1b1b1b',
    borderWidth: 1,
    alignItems: 'center',
    paddingTop: Platform.OS === 'android' ? 42 : 34,
  },
  title: {
    color: '#ffffff',
    fontSize: 34,
    fontWeight: '900',
    fontFamily: 'serif',
    marginBottom: 8,
  },
  searchBox: {
    width: '80%',
    height: 30,
    backgroundColor: '#d2d4d3',
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    color: '#202020',
    fontSize: 22,
    fontStyle: 'italic',
    padding: 0,
    marginLeft: 4,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 72,
  },
  chatRow: {
    height: 104,
    borderTopColor: '#595959',
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  firstChatRow: {
    borderTopWidth: 0,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#4a4a4a',
    borderColor: '#ffffff',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '800',
    fontFamily: 'serif',
  },
  chatInfo: {
    flex: 1,
  },
  chatTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chatName: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
    fontFamily: 'serif',
  },
  chatTime: {
    color: '#bdbdbd',
    fontSize: 12,
  },
  chatMessage: {
    color: '#cfcfcf',
    fontSize: 14,
    marginTop: 6,
  },
  chatDetailScreen: {
    flex: 1,
    backgroundColor: '#292929',
  },
  chatDetailHeader: {
    height: 96,
    backgroundColor: '#3f3f3f',
    borderBottomColor: '#1b1b1b',
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'android' ? 24 : 16,
    paddingHorizontal: 12,
  },
  backButton: {
    width: 38,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  detailAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#4a4a4a',
    borderColor: '#ffffff',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  detailAvatarText: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
    fontFamily: 'serif',
  },
  detailHeaderText: {
    flex: 1,
  },
  detailName: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '900',
    fontFamily: 'serif',
  },
  detailStatus: {
    color: '#d2d4d3',
    fontSize: 13,
    marginTop: 3,
  },
  detailActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailActionButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#4a4a4a',
    borderColor: '#ffffff',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  messagesList: {
    flex: 1,
  },
  messagesContent: {
    paddingHorizontal: 14,
    paddingTop: 18,
    paddingBottom: 18,
  },
  messageBubble: {
    maxWidth: '78%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
    marginBottom: 12,
  },
  myMessageBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#4a4a4a',
    borderBottomRightRadius: 4,
  },
  theirMessageBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#3f3f3f',
    borderBottomLeftRadius: 4,
  },
  messageText: {
    color: '#ffffff',
    fontSize: 16,
    lineHeight: 21,
  },
  messageTime: {
    color: '#cfcfcf',
    fontSize: 11,
    alignSelf: 'flex-end',
    marginTop: 5,
  },
  messageComposer: {
    minHeight: 70,
    backgroundColor: '#3f3f3f',
    borderTopColor: '#1b1b1b',
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
  },
  messageInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 92,
    borderRadius: 22,
    backgroundColor: '#d2d4d3',
    color: '#202020',
    fontSize: 16,
    paddingHorizontal: 16,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  contactInfoScreen: {
    flex: 1,
    backgroundColor: '#292929',
  },
  contactInfoHeader: {
    height: 88,
    backgroundColor: '#3f3f3f',
    borderBottomColor: '#1b1b1b',
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'android' ? 24 : 16,
    paddingHorizontal: 12,
  },
  contactInfoTitle: {
    color: '#ffffff',
    fontSize: 25,
    fontWeight: '900',
    fontFamily: 'serif',
  },
  contactProfileArea: {
    alignItems: 'center',
    paddingTop: 34,
    paddingBottom: 24,
    borderBottomColor: '#595959',
    borderBottomWidth: 1,
  },
  contactLargeAvatar: {
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: '#4a4a4a',
    borderColor: '#ffffff',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactLargeAvatarText: {
    color: '#ffffff',
    fontSize: 56,
    fontWeight: '900',
    fontFamily: 'serif',
  },
  contactName: {
    color: '#ffffff',
    fontSize: 31,
    fontWeight: '900',
    fontFamily: 'serif',
    marginTop: 16,
  },
  contactStatus: {
    color: '#cfcfcf',
    fontSize: 15,
    marginTop: 5,
  },
  contactActions: {
    height: 94,
    borderBottomColor: '#595959',
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  contactActionItem: {
    width: 92,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactActionText: {
    color: '#ffffff',
    fontSize: 13,
    marginTop: 7,
    fontWeight: '700',
  },
  contactInfoMenu: {
    paddingHorizontal: 18,
  },
  contactInfoRow: {
    minHeight: 78,
    borderBottomColor: '#595959',
    borderBottomWidth: 1,
    justifyContent: 'center',
  },
  contactInfoLabel: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    fontFamily: 'serif',
  },
  contactInfoValue: {
    color: '#cfcfcf',
    fontSize: 14,
    marginTop: 6,
  },
  callRow: {
    height: 104,
    borderTopColor: '#595959',
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  callInfo: {
    flex: 1,
  },
  callActionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#4a4a4a',
    borderColor: '#ffffff',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 7,
  },
  floatingActionButton: {
    position: 'absolute',
    right: 22,
    bottom: 86,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#ffffff',
    borderColor: '#3f3f3f',
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 8,
  },
  contactPickerScreen: {
    flex: 1,
    backgroundColor: '#292929',
  },
  contactPickerHeader: {
    height: 96,
    backgroundColor: '#3f3f3f',
    borderBottomColor: '#1b1b1b',
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'android' ? 24 : 16,
    paddingHorizontal: 12,
  },
  contactPickerTitle: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: '900',
    fontFamily: 'serif',
  },
  contactPickerList: {
    flex: 1,
  },
  contactPickerContent: {
    paddingBottom: 24,
  },
  registeredSearchBox: {
    borderBottomColor: '#595959',
    borderBottomWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  registeredSearchTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '900',
    fontFamily: 'serif',
    marginBottom: 10,
  },
  registeredSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  registeredSearchInput: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#d2d4d3',
    color: '#202020',
    fontSize: 15,
    paddingHorizontal: 13,
  },
  registeredSearchButton: {
    width: 62,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  registeredSearchButtonText: {
    color: '#292929',
    fontSize: 16,
    fontWeight: '900',
    fontFamily: 'serif',
  },
  registeredSearchError: {
    color: '#ffb3b3',
    fontSize: 13,
    lineHeight: 18,
    marginTop: 10,
  },
  groupActionRow: {
    minHeight: 92,
    borderBottomColor: '#595959',
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  groupActionIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#4a4a4a',
    borderColor: '#ffffff',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  groupActionTextWrap: {
    flex: 1,
  },
  groupActionTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '900',
    fontFamily: 'serif',
  },
  groupActionSubtitle: {
    color: '#cfcfcf',
    fontSize: 14,
    marginTop: 5,
  },
  pickerContactRow: {
    height: 94,
    borderTopColor: '#595959',
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  pickerContactInfo: {
    flex: 1,
  },
  pickerContactAction: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#4a4a4a',
    borderColor: '#ffffff',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 64,
    backgroundColor: '#3f3f3f',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  navButton: {
    width: 86,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileScreen: {
    flex: 1,
    backgroundColor: '#292929',
    alignItems: 'center',
    paddingTop: Platform.OS === 'android' ? 74 : 58,
    paddingHorizontal: 22,
    paddingBottom: 86,
  },
  profileTop: {
    alignItems: 'center',
    marginBottom: 34,
  },
  profilePhoto: {
    width: 138,
    height: 138,
    borderRadius: 69,
    backgroundColor: '#4a4a4a',
    borderColor: '#ffffff',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'visible',
  },
  profilePhotoMedia: {
    width: '100%',
    height: '100%',
    borderRadius: 69,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profilePhotoImage: {
    width: '100%',
    height: '100%',
  },
  editProfileButton: {
    position: 'absolute',
    right: -2,
    bottom: 4,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#d2d4d3',
    borderColor: '#292929',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileName: {
    color: '#ffffff',
    fontSize: 30,
    fontWeight: '900',
    fontFamily: 'serif',
    marginTop: 14,
  },
  profileAbout: {
    color: '#cfcfcf',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  editPhotoBadge: {
    position: 'absolute',
    right: -2,
    bottom: 4,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#d2d4d3',
    borderColor: '#292929',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoHint: {
    color: '#cfcfcf',
    fontSize: 14,
    marginTop: 10,
  },
  profileMenu: {
    width: '100%',
  },
  profileMenuItem: {
    height: 72,
    borderTopColor: '#595959',
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileMenuIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#4a4a4a',
    borderColor: '#ffffff',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  profileMenuText: {
    flex: 1,
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
    fontFamily: 'serif',
  },
  logoutMenuItem: {
    borderTopColor: '#7a3535',
  },
  logoutMenuIcon: {
    backgroundColor: '#3a2525',
    borderColor: '#ff6b6b',
  },
  logoutMenuText: {
    color: '#ff6b6b',
  },
  settingsScreen: {
    flex: 1,
    backgroundColor: '#292929',
  },
  settingsList: {
    flex: 1,
  },
  registeredPhoneBox: {
    minHeight: 82,
    borderBottomColor: '#595959',
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    backgroundColor: '#303030',
  },
  settingsRow: {
    minHeight: 78,
    borderBottomColor: '#595959',
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  settingsTextWrap: {
    flex: 1,
  },
  settingsSubtitle: {
    color: '#cfcfcf',
    fontSize: 13,
    marginTop: 5,
  },
  wallpaperRow: {
    minHeight: 116,
    borderBottomColor: '#595959',
    borderBottomWidth: 1,
    justifyContent: 'center',
    paddingVertical: 14,
  },
  wallpaperOptions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
  wallpaperOption: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderColor: '#ffffff',
    borderWidth: 1,
    marginRight: 12,
  },
  selectedWallpaperOption: {
    borderWidth: 3,
    borderColor: '#d2d4d3',
  },
  editProfileScreen: {
    flex: 1,
    backgroundColor: '#292929',
  },
  editProfileContent: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 34,
  },
  editField: {
    width: '100%',
    marginTop: 24,
  },
  editLabel: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    fontFamily: 'serif',
    marginBottom: 9,
  },
  editInput: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: '#d2d4d3',
    color: '#202020',
    fontSize: 17,
    paddingHorizontal: 14,
  },
  editAboutInput: {
    minHeight: 92,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  saveProfileButton: {
    width: '100%',
    height: 52,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
  },
  saveProfileText: {
    color: '#292929',
    fontSize: 19,
    fontWeight: '900',
    fontFamily: 'serif',
  },
});
