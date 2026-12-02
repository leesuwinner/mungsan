import {redirect} from 'next/navigation';import {currentUser} from '@/lib/supabase';import {AuthForm} from '@/components/AuthForm';import {AuthLayout} from '@/components/AuthLayout';
export default async function Page(){if(!await currentUser())redirect('/forgot-password?error=expired');return <AuthLayout><AuthForm mode="reset" ready/></AuthLayout>;}
