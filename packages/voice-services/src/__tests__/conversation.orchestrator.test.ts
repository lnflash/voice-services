import { describe, it, expect, beforeEach } from 'vitest';
import { ConversationOrchestrator, createConversationOrchestrator } from '../orchestrator/conversation.orchestrator';
import { VoiceService } from '../service/voice.service';

describe('ConversationOrchestrator', () => {
  let service: VoiceService;
  let orchestrator: ConversationOrchestrator;

  beforeEach(() => {
    service = new VoiceService();
    orchestrator = new ConversationOrchestrator(service);
  });

  describe('constructor', () => {
    it('creates with voice service', () => {
      expect(orchestrator).toBeInstanceOf(ConversationOrchestrator);
    });

    it('creates with custom config', () => {
      const orch = new ConversationOrchestrator(service, {
        maxHistoryLength: 100,
        keepAudioInHistory: true,
      });
      expect(orch).toBeInstanceOf(ConversationOrchestrator);
    });
  });

  describe('getState', () => {
    it('returns initial state', () => {
      const state = orchestrator.getState();
      expect(state.id).toMatch(/^conv_/);
      expect(state.messages).toEqual([]);
      expect(state.startedAt).toBeInstanceOf(Date);
      expect(state.lastActivityAt).toBeInstanceOf(Date);
    });
  });

  describe('getMessages', () => {
    it('returns empty array initially', () => {
      const messages = orchestrator.getMessages();
      expect(messages).toEqual([]);
    });
  });

  describe('getContext', () => {
    it('returns empty array initially', () => {
      const context = orchestrator.getContext();
      expect(context).toEqual([]);
    });
  });

  describe('clear', () => {
    it('resets state', () => {
      const originalId = orchestrator.getState().id;
      orchestrator.clear();
      const newState = orchestrator.getState();
      expect(newState.id).not.toBe(originalId);
      expect(newState.messages).toEqual([]);
    });
  });

  describe('processText', () => {
    it('returns error when service not initialized', async () => {
      const result = await orchestrator.processText('test');
      expect(result.success).toBe(false);
    });
  });

  describe('processVoice', () => {
    it('returns error when service not initialized', async () => {
      const audioBuffer = new ArrayBuffer(100);
      const result = await orchestrator.processVoice(audioBuffer);
      expect(result.success).toBe(false);
    });
  });

  describe('speak', () => {
    it('returns error when service not initialized', async () => {
      const result = await orchestrator.speak('test');
      expect(result.success).toBe(false);
    });
  });

  describe('callbacks', () => {
    it('supports onError callback', async () => {
      let errorReceived = false;
      const orch = new ConversationOrchestrator(service, {
        onError: () => {
          errorReceived = true;
        },
      });
      await orch.processText('test');
      expect(errorReceived).toBe(true);
    });
  });
});

describe('createConversationOrchestrator', () => {
  it('creates an orchestrator', () => {
    const service = new VoiceService();
    const orchestrator = createConversationOrchestrator(service);
    expect(orchestrator).toBeInstanceOf(ConversationOrchestrator);
  });

  it('creates an orchestrator with config', () => {
    const service = new VoiceService();
    const orchestrator = createConversationOrchestrator(service, {
      maxHistoryLength: 50,
    });
    expect(orchestrator).toBeInstanceOf(ConversationOrchestrator);
  });
});
