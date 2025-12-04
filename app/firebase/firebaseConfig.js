import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

// TODO: Substituir estes valores pelos dados do seu projeto Firebase
// (Firebase Console > Configurações do projeto > Seus apps > SDK de configuração)
const firebaseConfig = {
  apiKey: 'SEU_API_KEY_AQUI',
  authDomain: 'SEU_AUTH_DOMAIN_AQUI',
  projectId: 'SEU_PROJECT_ID_AQUI',
  storageBucket: 'SEU_STORAGE_BUCKET_AQUI',
  messagingSenderId: 'SEU_MESSAGING_SENDER_ID_AQUI',
  appId: 'SEU_APP_ID_AQUI',
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
