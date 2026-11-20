import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';

function VoiceSearch({ onSearch, onClose }) {
  const { tr, lang } = useLanguage();
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [status, setStatus] = useState('idle');
  const recognitionRef = useRef(null);
  // Всегда вызываем самую свежую функцию поиска (иначе она «помнит» пустой список товаров)
  const onSearchRef = useRef(onSearch);
  const onCloseRef = useRef(onClose);
  onSearchRef.current = onSearch;
  onCloseRef.current = onClose;

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.lang = lang === 'en' ? 'en-US' : 'ru-RU';
      recognitionRef.current.interimResults = true;
      recognitionRef.current.continuous = false;

      recognitionRef.current.onresult = (event) => {
        const result = event.results[event.results.length - 1];
        const text = result[0].transcript;
        setTranscript(text);
        
        if (result.isFinal) {
          setStatus('ok');
          setTimeout(() => {
            onSearchRef.current(text);
            onCloseRef.current();
          }, 1000);
        }
      };

      recognitionRef.current.onerror = (event) => {
        setStatus('error:' + event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
        if (!transcript) setStatus('idle');
      };
    }

    return () => {
      if (recognitionRef.current) recognitionRef.current.stop();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert(tr('Голосовой поиск не поддерживается в вашем браузере. Используйте Chrome.'));
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
      setStatus('idle');
    } else {
      setTranscript('');
      recognitionRef.current.start();
      setIsListening(true);
      setStatus('listening');
    }
  };

  const renderStatus = () => {
    if (status === 'ok') return tr('Распознано!');
    if (status === 'listening') return tr('Говорите...');
    if (status.startsWith('error:')) return tr('Ошибка:') + ' ' + status.slice(6);
    return tr('Нажмите и говорите');
  };

  const voiceCommands = [
    { text: 'Покажи рубашки', query: 'рубашка' },
    { text: 'Найди кроссовки', query: 'кроссовка' },
    { text: 'Покажи часы', query: 'часы' },
    { text: 'Найди наушники', query: 'наушник' },
    { text: 'Покажи одежду', query: 'Одежда' },
    { text: 'Покажи электронику', query: 'Электроника' },
  ];

  return (
    <div className="voice-search active">
      <div className="voice-search__overlay" onClick={onClose}></div>
      <div className="voice-search__modal">
        <button className="voice-search__close" onClick={onClose}><i className="fa-solid fa-xmark"></i></button>
        
        <div className="voice-search__icon" onClick={toggleListening}>
          <div className={`voice-search__pulse ${isListening ? 'active' : ''}`}></div>
          <i className={`fas fa-microphone${isListening ? '' : '-alt'}`}></i>
        </div>

        <h3>{renderStatus()}</h3>
        
        {transcript && (
          <div className="voice-search__transcript">
            "{transcript}"
          </div>
        )}

        <p style={{marginTop:'12px',color:'#999',fontSize:'13px'}}>
          {isListening ? tr('Говорите...') : tr('Нажмите на микрофон и скажите что ищете')}
        </p>

        <div className="voice-search__commands">
          <p>{tr('Примеры команд:')}</p>
          <div className="voice-search__commands-grid">
            {voiceCommands.map((cmd, i) => (
              <button key={i} onClick={() => { onSearch(cmd.query); onClose(); }}>
                <i className="fa-solid fa-quote-left"></i> {tr(cmd.text)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default VoiceSearch;