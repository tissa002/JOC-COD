import React, { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { User, StaffMember } from '../types';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { getAuth } from 'firebase/auth';

interface AuthContextType {
  user: User | null;
  firebaseUser: FirebaseUser | null;
  staffProfile: StaffMember | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  isAdmin: boolean;
  isStaff: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

import { syncManager } from '../services/syncManager';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [staffProfile, setStaffProfile] = useState<StaffMember | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, async (fUser) => {
      setFirebaseUser(fUser);
      if (fUser) {
        const profile = await authService.getUserProfile(fUser.uid);
        setStaffProfile(profile);
        // Map StaffMember to User for backward compatibility if needed
        if (profile) {
          setUser({
            uid: profile.id,
            email: profile.email,
            role: profile.role === 'admin' ? 'admin' : 'staff',
            displayName: profile.name
          });
          
          // Trigger initial pull
          syncManager.initialPull(fUser.uid);
        }
      } else {
        setUser(null);
        setStaffProfile(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const login = async () => {
    setLoading(true);
    try {
      await authService.loginWithGoogle();
    } catch (error) {
      console.error('Login failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await authService.logout();
  };

  const isAdmin = user?.role === 'admin';
  const isStaff = user?.role === 'staff';

  return (
    <AuthContext.Provider value={{ 
      user, 
      firebaseUser, 
      staffProfile, 
      loading, 
      login, 
      logout,
      isAdmin,
      isStaff
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
