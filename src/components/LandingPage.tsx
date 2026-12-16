import React from 'react';
import { CourseModule, User } from '../types';
import { NetflixCourseCatalog } from './NetflixCourseCatalog';

interface LandingPageProps {
  modules?: CourseModule[];
  currentUser?: User | null;
  onGoToAuth: (mode?: 'login' | 'register') => void;
  onEnterCourse?: (targetModuleId?: string, targetLessonId?: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  modules = [],
  currentUser,
  onGoToAuth,
  onEnterCourse = () => onGoToAuth('login')
}) => {
  return (
    <NetflixCourseCatalog
      modules={modules}
      currentUser={currentUser}
      onGoToAuth={onGoToAuth}
      onEnterCourse={onEnterCourse}
    />
  );
};
