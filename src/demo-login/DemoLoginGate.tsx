import { useState, type ReactNode } from 'react'
import { Button, Card, Flex, Form, Input } from 'antd'
import { LockOutlined, MailOutlined } from '@ant-design/icons'
import { useDesign } from '../design/base/components/DesignProvider'
import FieldLabel from '../design/base/components/FieldLabel'
import './demo-login.css'

/**
 * A demo gate, not security. The password ships in the client bundle by design: this app
 * exists to show the screens to a prospect, and the sign-in is part of that story rather
 * than real access control. Any well-formed email is accepted with the demo password.
 *
 * It wears the app's design system, so it sits inside <DesignProvider> in the entry file.
 * To remove it, delete this folder and the <DemoLoginGate> wrapper there.
 */
const DEMO_PASSWORD = 'geniusee'
const STORAGE_KEY = 'demo-crown-english.demo-session'

type Session = { email: string }

function readSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
}

/* Renders the app once signed in. The session lives in sessionStorage, so closing the tab
   signs out and the app itself needs no sign-out control. */
export function DemoLoginGate({ children }: { children: ReactNode }) {
  const { brand } = useDesign()
  const [session, setSession] = useState<Session | null>(readSession)
  const [form] = Form.useForm<{ email: string; password: string }>()

  if (session) return <>{children}</>

  const submit = ({ email, password }: { email: string; password: string }) => {
    if (password !== DEMO_PASSWORD) {
      form.setFields([{ name: 'password', errors: ['This is not the demo password. Check your invitation and try again.'] }])
      return
    }
    const next: Session = { email: email.trim() }
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // An unavailable sessionStorage costs the reload, not the sign-in.
    }
    setSession(next)
  }

  return (
    <main className="demo-login">
      <Card className="demo-login-card">
        <Flex vertical gap={24}>
          <span className="brand">
            <span className="brand-mark">{brand.mark}</span>
            <span className="brand-name">{brand.name}</span>
          </span>
          <div>
            <h1 className="section-title page-head-title">Open the demo</h1>
            <p className="section-desc">All data in this demo is sample data.</p>
          </div>
          <Form form={form} layout="vertical" requiredMark={false} validateTrigger="onSubmit" onFinish={submit}>
            <Form.Item name="email" validateFirst rules={[{ required: true, whitespace: true, message: 'Enter your email address.' }, { type: 'email', transform: (v?: string) => v?.trim(), message: 'Enter an email address, like name@example.com.' }]}
              label={<FieldLabel required hint="Your work email. We do not send anything to it.">Email</FieldLabel>}>
              <Input prefix={<MailOutlined />} placeholder="name@example.com" autoComplete="username" autoFocus />
            </Form.Item>
            <Form.Item name="password" rules={[{ required: true, message: 'Enter the demo password.' }]}
              label={<FieldLabel required hint="The one we sent with the link to this demo.">Demo password</FieldLabel>}>
              <Input.Password prefix={<LockOutlined />} placeholder="Enter the demo password" autoComplete="current-password" />
            </Form.Item>
            <Button type="primary" size="large" block htmlType="submit">Open demo</Button>
          </Form>
        </Flex>
      </Card>
    </main>
  )
}
