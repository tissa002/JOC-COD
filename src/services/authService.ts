import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged,
  User as FirebaseUser 
} from 'firebase/auth';
import { doc, getDoc, setDoc, collection, getDocs } from 'firebase/firestore';
import { db as firestore } from '../firebase';
import { User, StaffMember } from '../types';
import { db } from './db';

export class AuthService {
  private auth = getAuth();

  async loginWithGoogle() {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(this.auth, provider);
    const user = result.user;

    // Check if user exists in Firestore
    const userDoc = await getDoc(doc(firestore, 'staff', user.uid));
    
    if (!userDoc.exists()) {
      // If first user, make them admin
      const staffSnapshot = await getDocs(collection(firestore, 'staff'));
      const isFirstUser = staffSnapshot.empty;

      const newUser: StaffMember = {
        id: user.uid,
        name: user.displayName || user.email?.split('@')[0] || 'Admin',
        email: user.email || '',
        phone: '',
        role: isFirstUser ? 'admin' : 'staff',
        active: true,
        commissionRate: 0,
        bonusThreshold: 0,
        bonusAmount: 0,
        permissions: {
          dashboard: true,
          orders: true,
          products: true,
          customers: true,
          reports: true,
          expenses: true,
          settings: true,
          shipping: true,
          staff: true,
          chatbot: true,
          profit: true,
          debts: true
        },
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(firestore, 'staff', user.uid), newUser);
      return newUser;
    }

    return userDoc.data() as StaffMember;
  }

  async logout() {
    await signOut(this.auth);
    // await db.delete(); // Clear local data on logout for security
    window.location.reload();
  }

  getCurrentUser(): Promise<FirebaseUser | null> {
    return new Promise((resolve) => {
      onAuthStateChanged(this.auth, (user) => {
        resolve(user);
      });
    });
  }

  async getUserProfile(uid: string): Promise<StaffMember | null> {
    const userDoc = await getDoc(doc(firestore, 'staff', uid));
    if (userDoc.exists()) {
      return userDoc.data() as StaffMember;
    }
    return null;
  }

  async getStaffProfile(uid: string): Promise<StaffMember | null> {
    return this.getUserProfile(uid);
  }
}

export const authService = new AuthService();
