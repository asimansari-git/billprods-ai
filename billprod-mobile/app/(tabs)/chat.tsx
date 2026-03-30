import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import Markdown from 'react-native-markdown-display';
import { ChatMessage } from '../../types';
import * as API from '../../services/apiService';

export default function ChatScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: "Hi! I can help you analyze your spending or answer questions about your bills. What would you like to know?",
      timestamp: Date.now()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    const history = messages.map(m => ({
      role: m.role,
      parts: [{ text: m.text }]
    }));

    try {
      const responseText = await API.chatWithAI(userMsg.text, history);

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (error: any) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={{ flex: 1 }} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View className="flex-1 bg-slate-50 pt-12">
        {/* Header */}
        <View className="px-6 pb-4 bg-slate-50 border-b border-slate-100 flex-row items-center gap-3">
          <View className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
             <Text className="text-xl">🤖</Text>
          </View>
          <View>
            <Text className="text-lg font-bold text-slate-900">Financial Assistant</Text>
            <Text className="text-xs text-slate-500">Powered by AI</Text>
          </View>
        </View>

        {/* Messages */}
        <ScrollView 
          ref={scrollViewRef}
          className="flex-1 p-4" 
          contentContainerStyle={{ gap: 16, paddingBottom: 20 }}
          onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.map((msg) => (
            <View
              key={msg.id}
              className={`flex-row ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <View
                className={`max-w-[85%] p-4 rounded-2xl shadow-sm ${
                  msg.role === 'user'
                    ? 'bg-[#0EA5E9]' // rounded-br-none doesn't fully translate via nativewind simply, rely on standard border radius
                    : 'bg-white border border-slate-100'
                }`}
                style={{
                    borderBottomRightRadius: msg.role === 'user' ? 4 : 16,
                    borderBottomLeftRadius: msg.role === 'model' ? 4 : 16,
                }}
              >
                {msg.role === 'model' ? (
                  <Markdown style={{ body: { color: '#334155', fontSize: 14 } }}>
                    {msg.text}
                  </Markdown>
                ) : (
                  <Text className="text-white text-sm">{msg.text}</Text>
                )}
              </View>
            </View>
          ))}
          {isLoading && (
            <View className="flex-row justify-start">
              <View className="bg-white px-4 py-3 rounded-2xl border border-slate-100 shadow-sm flex-row items-center gap-2" style={{ borderBottomLeftRadius: 4 }}>
                <ActivityIndicator size="small" color="#0EA5E9" />
                <Text className="text-xs text-slate-400">Thinking...</Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Input */}
        <View className="p-4 bg-white border-t border-slate-100 pb-8">
          <View className="flex-row gap-2">
            <TextInput
              value={input}
              onChangeText={setInput}
              onSubmitEditing={handleSend}
              placeholder="Ask about your spending..."
              className="flex-1 px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-full text-slate-800"
              returnKeyType="send"
            />
            <Pressable
              onPress={handleSend}
              disabled={!input.trim() || isLoading}
              className={`p-3 rounded-full flex items-center justify-center ${!input.trim() || isLoading ? 'bg-slate-300' : 'bg-[#0EA5E9]'}`}
            >
                <Text className="text-white font-bold">Ask</Text>
            </Pressable>
          </View>
          <Text className="text-[10px] text-center text-slate-400 mt-2">AI can make mistakes.</Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
