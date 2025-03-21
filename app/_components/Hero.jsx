import Image from 'next/image';
import React from 'react';

function Hero() {
  return (
    <div>
      <section className="bg-gradient-to-r from-gray-100 to-blue-50">
        <div className="mx-auto max-w-screen-xl px-4 py-32 lg:flex">
          <div className="mx-auto max-w-xl text-center">
            <h1 className="text-3xl font-extrabold text-gray-900 sm:text-5xl">
              Manage Your Expenses
              <strong className="font-extrabold text-indigo-500 sm:block">
                Control Your Money
              </strong>
            </h1>

            <p className="mt-4 text-gray-600 sm:text-xl/relaxed">
              Start managing your expenses with ease. Keep track of your expenses and income with our easy-to-use interface.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <a
                className="block w-full rounded-sm bg-indigo-600 px-12 py-3 text-sm font-medium text-white shadow-md hover:bg-indigo-700 focus:ring-4 focus:ring-indigo-500 focus:outline-none sm:w-auto"
                href="/sign-in"
              >
                Get Started
              </a>
            </div>
          </div>
        </div>
        <div className="mt-12 flex justify-center">
          <Image
            src="/deshboard.png"
            alt="Dashboard preview"
            width={600}
            height={400}
            className="rounded-lg shadow-lg max-w-full h-auto"
          /> 
        </div>
      </section>
    </div>
  );
}

export default Hero;