import React, { useState } from 'react';
import HomeIcon from './icons/HomeIcon';

interface LoginProps {
    onLogin: (apartment: string, password: string) => Promise<boolean>;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
    const [apartment, setApartment] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);
        const success = await onLogin(apartment, password);
        if (!success) {
            setError('מספר דירה או סיסמה שגויים.');
            setIsLoading(false);
            setPassword(''); // Clear password field on failure
        }
        // On success, the parent component will handle the state change
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-100">
            <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-2xl shadow-xl animate-fade-in-down">
                <div className="text-center">
                    <div className="inline-block bg-gradient-to-br from-sky-500 to-sky-600 p-4 rounded-2xl shadow-lg mb-4">
                        <HomeIcon className="h-10 w-10 text-white" />
                    </div>
                    <h1 className="text-3xl font-extrabold text-gray-800 tracking-tight">
                        ועד בית חכם <span className="text-sky-500 font-normal">Plus AI</span>
                    </h1>
                    <p className="mt-2 text-gray-500">נא להזין פרטי התחברות</p>
                </div>
                
                <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
                    <div className="rounded-md shadow-sm -space-y-px">
                        <div>
                            <label htmlFor="apartment" className="sr-only">מספר דירה</label>
                            <input
                                id="apartment"
                                name="apartment"
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                required
                                value={apartment}
                                onChange={(e) => setApartment(e.target.value)}
                                className="appearance-none rounded-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-sky-500 focus:border-sky-500 focus:z-10 sm:text-sm"
                                placeholder="מספר דירה"
                            />
                        </div>
                        <div>
                            <label htmlFor="password-input" className="sr-only">סיסמה</label>
                            <input
                                id="password-input"
                                name="password"
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="appearance-none rounded-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-sky-500 focus:border-sky-500 focus:z-10 sm:text-sm"
                                placeholder="סיסמה"
                            />
                        </div>
                    </div>
                    
                    {error && (
                        <p className="text-sm text-red-600 text-center font-medium">{error}</p>
                    )}

                    <div>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-sky-600 hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 disabled:bg-sky-300"
                        >
                            {isLoading ? 'מתחבר...' : 'התחברות'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default Login;