import { useEffect, useState } from 'react';
import { App as AntApp, Badge, Button, Card, Empty, Flex, Input, Tooltip, Typography } from 'antd';
import { CheckOutlined, SendOutlined, WarningOutlined } from '@ant-design/icons';
import { useSearchParams } from 'react-router';
import ClampText from '../design/base/components/ClampText';
import FillCard, { SplitView } from '../design/base/components/FillCard';
import ItemList from '../design/base/components/ItemList';
import PageHead from '../design/base/components/PageHead';
import PersonAvatar from '../design/base/components/PersonAvatar';
import { ME_TEACHER, PARENT, fmtDateTime, type Thread } from '../data';
import { useMarkSeen, useStore } from '../store';

/** Out-of-class messaging for parents and teachers: one component, two sides of the same threads. */
export default function Messages({ side }: { side: 'parent' | 'teacher' }) {
  const { s, send } = useStore();
  const { message } = AntApp.useApp();
  const [params, setParams] = useSearchParams();
  const [draft, setDraft] = useState('');
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const threads = s.threads.filter((t) => (side === 'parent' ? t.parent === PARENT.name : t.teacherId === ME_TEACHER));
  const current = threads.find((t) => t.id === params.get('t')) ?? threads[0];
  const teacherOf = (t: Thread) => s.teachers.find((x) => x.id === t.teacherId);
  const other = (t: Thread) => (side === 'parent' ? teacherOf(t)?.name ?? 'Teacher' : t.parent);
  const photo = (t: Thread) => (side === 'parent' ? teacherOf(t)?.photo : undefined);
  const lastOf = (t: Thread) => t.messages[t.messages.length - 1];
  const isNew = (t: Thread) => {
    const last = lastOf(t);
    return !!last && last.from !== side && Date.now() - last.at < 12 * 3_600_000 && !s.seen[`msg:${side}:${last.id}`];
  };

  useEffect(() => setDraft(''), [current?.id]);
  // The conversation that is open has been read: its badge goes (B18).
  const openLast = current ? lastOf(current) : undefined;
  useMarkSeen(openLast && openLast.from !== side ? [`msg:${side}:${openLast.id}`] : []);

  const submit = () => {
    const text = draft.trim();
    if (!text || !current) return;
    const flag = send(current.id, side, text);
    setDraft('');
    if (flag) message.warning(`Message sent to ${other(current)}. It contains a ${flag.toLowerCase()}, so Crown English admins get an alert.`);
    else message.success(`Message sent to ${other(current)}. They also get it by email.`);
  };

  const head = (
    <PageHead title="Messages" sub={side === 'parent' ? 'Talk with the teachers of your children. Keep all contact on Crown English.' : 'Talk with the parents of your students. Keep all contact on Crown English.'} />
  );
  if (threads.length === 0 || !current) {
    return (
      <Flex vertical gap={24}>
        {head}
        <Card><Empty description={side === 'parent' ? 'No conversations yet. Open a teacher profile and send a message.' : 'No conversations yet. A parent starts the first one from your profile.'} /></Card>
      </Flex>
    );
  }

  return (
    <Flex vertical gap={24}>
      {head}
      <FillCard>
        <SplitView
          sideLabel="Conversations"
          side={
            <ItemList
              label="Conversations"
              items={threads.map((t) => {
                const last = lastOf(t);
                return {
                  key: t.id,
                  lead: <PersonAvatar name={other(t)} src={photo(t)} />,
                  title: other(t),
                  meta: <ClampText>{last ? last.text : 'No messages yet'}</ClampText>,
                  extra: isNew(t) && t.id !== current.id ? <Badge count="New" size="small" /> : undefined,
                  selected: t.id === current.id,
                  onClick: () => setParams({ t: t.id }),
                };
              })}
            />
          }
        >
          <header className="split-view-head">
            <PersonAvatar name={other(current)} src={photo(current)} size={36} />
            <div style={{ minWidth: 0 }}>
              <Typography.Text strong style={{ display: 'block' }}>{other(current)}</Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>{side === 'parent' ? teacherOf(current)?.headline : `Parent - writes to ${teacherOf(current)?.name}`}</Typography.Text>
            </div>
          </header>
          <div className="split-view-scroll">
            {current.messages.length === 0 ? <Typography.Text type="secondary">No messages yet. Write the first one below.</Typography.Text> : null}
            {current.messages.map((m) => {
              const mine = m.from === side;
              return (
                <div key={m.id} className={`chat-bubble${mine ? ' is-mine' : ''}`}>
                  <div>{!mine && shown[m.id] ? m.tr : m.text}</div>
                  <div className="chat-meta">
                    <span>{fmtDateTime(m.at)}</span>
                    {mine ? (
                      <>
                        {m.flag ? (
                          <Tooltip title={`A ${m.flag.toLowerCase()} was found in this message, so Crown English admins got an alert. Keep all contact and payments on the platform.`}>
                            <span className="chat-meta-icon" tabIndex={0} role="img" aria-label={`${m.flag} found, admins alerted`}><WarningOutlined /></span>
                          </Tooltip>
                        ) : null}
                        <Tooltip title="Delivered. The other person also got this message by email, with a link to reply on Crown English.">
                          <span className="chat-meta-icon" tabIndex={0} role="img" aria-label="Delivered, with an email copy"><CheckOutlined /></span>
                        </Tooltip>
                      </>
                    ) : (
                      <Button type="link" size="small" className="chat-meta-action" onClick={() => setShown((x) => ({ ...x, [m.id]: !x[m.id] }))}>{shown[m.id] ? 'Show original' : 'Translate message'}</Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <footer className="split-view-foot">
            <Flex gap={8} align="flex-end">
              <Input.TextArea aria-label={`Message to ${other(current)}`} autoSize={{ minRows: 1, maxRows: 4 }} value={draft} onChange={(e) => setDraft(e.target.value)}
                placeholder={`Write to ${other(current)}`} onPressEnter={(e) => { if (!e.shiftKey) { e.preventDefault(); submit(); } }} />
              <Button type="primary" icon={<SendOutlined />} disabled={!draft.trim()} onClick={submit}>Send</Button>
            </Flex>
          </footer>
        </SplitView>
      </FillCard>
    </Flex>
  );
}
