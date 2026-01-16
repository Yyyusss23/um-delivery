'use client';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { User, Package, Car } from 'lucide-react';
import Link from 'next/link';

export default function RegisterPage() {
    return (
        <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-4">
            <div className="w-full max-w-2xl space-y-8">
                <div className="text-center space-y-2">
                    <h1 className="text-3xl font-bold tracking-tight text-neutral-900">Create an Account</h1>
                    <p className="text-neutral-500">Choose how you want to use UM Delivery</p>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                    {/* Sender / Student */}
                    <Link href="/register/student" className="group">
                        <Card className="p-8 h-full transition-all duration-200 hover:shadow-lg hover:border-blue-500/50 cursor-pointer flex flex-col items-center text-center space-y-4">
                            <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                                <Package className="w-8 h-8 text-blue-600" />
                            </div>
                            <div>
                                <h3 className="text-xl font-semibold text-neutral-900">I want to Send</h3>
                                <p className="text-sm text-neutral-500 mt-2">
                                    For students and staff who need to send items or order food.
                                </p>
                            </div>
                            <Button className="w-full mt-4 bg-white text-blue-600 border border-blue-200 hover:bg-blue-50 hover:text-blue-700">
                                Register as Sender
                            </Button>
                        </Card>
                    </Link>

                    {/* Driver */}
                    <Link href="/register/driver" className="group">
                        <Card className="p-8 h-full transition-all duration-200 hover:shadow-lg hover:border-yellow-500/50 cursor-pointer flex flex-col items-center text-center space-y-4">
                            <div className="w-16 h-16 rounded-2xl bg-yellow-50 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                                <Car className="w-8 h-8 text-yellow-600" />
                            </div>
                            <div>
                                <h3 className="text-xl font-semibold text-neutral-900">I want to Drive</h3>
                                <p className="text-sm text-neutral-500 mt-2">
                                    For students who want to earn money by delivering items.
                                </p>
                            </div>
                            <Button className="w-full mt-4 bg-white text-yellow-600 border border-yellow-200 hover:bg-yellow-50 hover:text-yellow-700">
                                Register as Driver
                            </Button>
                        </Card>
                    </Link>
                </div>

                <div className="text-center">
                    <p className="text-sm text-neutral-500">
                        Already have an account?{' '}
                        <Link href="/login" className="font-medium text-blue-600 hover:text-blue-500">
                            Sign in
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
