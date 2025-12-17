// app/_layout.jsx
import React from 'react';
import { Tabs } from 'expo-router';
import { Image } from 'react-native';
import { MealsProvider } from '../hooks/MealsContext';

import HomeIcon from '../assets/home.png';
import DetailsIcon from '../assets/details.png';
import CaloriesIcon from '../assets/settings.png';

const ACCENT = '#7B5CFF';
const BG = '#050509';
const TEXT_SECONDARY = '#9FA3B8';

export default function RootLayout() {
  return (
    <MealsProvider>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: BG,
            borderTopColor: '#1E2230',
            height: 64,
            paddingBottom: 10,
          },
          tabBarActiveTintColor: ACCENT,
          tabBarInactiveTintColor: TEXT_SECONDARY,
          tabBarLabelStyle: {
            fontSize: 11,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Главная',
            tabBarIcon: ({ color }) => (
              <Image
                source={HomeIcon}
                style={{ width: 22, height: 22, tintColor: color }}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="details"
          options={{
            title: 'Подробно',
            tabBarIcon: ({ color }) => (
              <Image
                source={DetailsIcon}
                style={{ width: 22, height: 22, tintColor: color }}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="calories"
          options={{
            title: 'Норма',
            tabBarIcon: ({ color }) => (
              <Image
                source={CaloriesIcon}
                style={{ width: 22, height: 22, tintColor: color }}
              />
            ),
          }}
        />
      </Tabs>
    </MealsProvider>
  );
}
