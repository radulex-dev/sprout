'use client';

import classNames from 'classnames';
import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

// Constants
import { CONFIRM_LABEL, INSTALL_GUIDE_CONTENT } from './InstallGuide/constants';
import { ButtonVariant } from '@/design-system/Button/constants';
import { ToastVariant } from '@/design-system/Toast/constants';
import { VERIFY_COOLDOWN_SECONDS } from './constants';

// Components
import AboutCard from './AboutCard';
import CreditsCard from './CreditsCard';
import InstallCard from './InstallCard';
import InstallGuide from './InstallGuide';
import NotificationsSection from './NotificationsSection';
import SettingsCard from './SettingsCard';
import AlertDialog from '@/design-system/AlertDialog';

// Hooks
import { useInstall } from '@/hooks';
import { useToast } from '@/design-system/hooks/useToast';

// Services
import { InstallPlatform } from '@/services/install';

// Auth
import { authClient } from '@/lib/auth/auth-client';

// Styles
import styles from './styles.module.css';

// Types
import type { SettingsUser } from './types';
import type { Plant } from '@/types';

export interface Props extends React.ComponentProps<'div'> {
    plants: Plant[];
    user: SettingsUser;
}

const SettingsScreen: React.FunctionComponent<Props> = ({ plants, user, className, ...props }) => {
    const classes = classNames(styles.root, className);

    const router = useRouter();
    const showToast = useToast();
    const { isStandalone, platform, browser, canPrompt, promptInstall } = useInstall();
    const [isGuideOpen, setIsGuideOpen] = useState(false);
    const [verifyCooldown, setVerifyCooldown] = useState(0);

    const guidePlatform = platform ?? InstallPlatform.Other;
    const guideContent = INSTALL_GUIDE_CONTENT[guidePlatform];

    useEffect(() => {
        if (verifyCooldown <= 0) {
            return;
        }

        const timeout = setTimeout(() => {
            setVerifyCooldown((remaining) => {
                return remaining - 1;
            });
        }, 1000);

        return () => {
            clearTimeout(timeout);
        };
    }, [verifyCooldown]);

    const handleSignOut = useCallback(async () => {
        await authClient.signOut();

        router.push('/login');
        router.refresh();
    }, [router]);

    const handleVerify = useCallback(async () => {
        setVerifyCooldown(VERIFY_COOLDOWN_SECONDS);

        try {
            const response = await fetch('/api/email/resend-verification', {
                method: 'POST'
            });

            if (response.status === 503) {
                showToast({
                    timeout: 5000,
                    variant: ToastVariant.Warning,
                    title: 'Email delivery is not configured on this server.'
                });

                return;
            }

            if (response.status === 409) {
                showToast({
                    timeout: 5000,
                    variant: ToastVariant.Info,
                    title: 'This address is already verified.'
                });

                return;
            }

            if (!response.ok) {
                showToast({
                    timeout: 5000,
                    variant: ToastVariant.Error,
                    title: 'The verification email could not be sent.'
                });

                return;
            }

            showToast({
                timeout: 5000,
                variant: ToastVariant.Success,
                title: 'Verification email requested. Check your inbox.'
            });
        } catch (error) {
            showToast({
                timeout: 5000,
                variant: ToastVariant.Error,
                title: error instanceof Error ? error.message : 'The verification email could not be sent.'
            });
        }
    }, [showToast]);

    const handleShowSteps = useCallback(() => {
        setIsGuideOpen(true);
    }, []);

    const handleInstall = useCallback(async () => {
        if (canPrompt) {
            await promptInstall();

            return;
        }

        handleShowSteps();
    }, [canPrompt, promptInstall, handleShowSteps]);

    const handleCloseInstallGuide = useCallback(() => {
        setIsGuideOpen(false);
    }, []);

    const renderSettingsCard = () => {
        return (
            <SettingsCard user={user} verifyCooldown={verifyCooldown} onVerify={handleVerify} onSignOut={handleSignOut} className={styles.wide}>
                <NotificationsSection />
            </SettingsCard>
        );
    };

    const renderInstallCard = () => {
        return (
            <InstallCard isInstalled={isStandalone === true} canPrompt={canPrompt} onInstall={handleInstall} onShowSteps={handleShowSteps} className={styles.install} />
        );
    };

    const renderAboutCard = () => {
        return (
            <AboutCard className={styles.about} plantCount={plants.length} />
        );
    };

    const renderCreditsCard = () => {
        return (
            <CreditsCard className={styles.about} />
        );
    };

    const renderContent = () => {
        return (
            <div className={styles.cards}>
                {renderSettingsCard()}
                {renderInstallCard()}
                {renderAboutCard()}
                {renderCreditsCard()}
            </div>
        );
    };

    const renderInstallGuide = () => {
        return (
            <AlertDialog isOpen={isGuideOpen} title={guideContent.title} description={guideContent.description} confirmLabel={CONFIRM_LABEL} confirmVariant={ButtonVariant.Primary} hideCancel onConfirm={handleCloseInstallGuide} onCancel={handleCloseInstallGuide}>
                <InstallGuide platform={guidePlatform} browser={browser} />
            </AlertDialog>
        );
    };

    return (
        <div className={classes} {...props}>
            <header className={styles.appHeader}>
                <div>
                    <h1>
                        Settings
                    </h1>
                    <div className={styles.sub}>
                        Notifications & data
                    </div>
                </div>
            </header>

            {renderContent()}
            {renderInstallGuide()}
        </div>
    );
};

export default SettingsScreen;
