module.exports = {
    "tools": [
        {
            "function_declarations": [
                {
                    "name": "searchIIMStudent",
                    "description": "Search for student details. If a name is provided, returns specific student info. If NO name is provided, returns the FULL LIST of all students.",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "name": {
                                "type": "string",
                                "description": "Optional. The name of the student. Leave empty to list all students."
                            },
                            "program": {
                                "type": "string",
                                "description": "Optional program name (e.g. MBA, Executive MBA) to filter by."
                            }
                        }
                    }
                },
                {
                    "name": "searchIIMSpeaker",
                    "description": "Search for speaker details. Use this for 'Speaker Lookup' intents. If a name is provided, it returns specific details. If NO name is provided, it returns the FULL LIST of all speakers.",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "name": {
                                "type": "string",
                                "description": "Optional. The name of the speaker. Leave empty to list all speakers."
                            }
                        }
                    }
                },
                {
                    "name": "searchIIMAgenda",
                    "description": "Search the CEO Immersion Program agenda. If NO date or session is provided, returns the FULL AGENDA. Can also filter by time to find current/overlapping sessions.",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "date": {
                                "type": "string",
                                "description": "Optional. The date to look up agenda for (YYYY-MM-DD or descriptive like 'Day 2')."
                            },
                            "time": {
                                "type": "string",
                                "description": "Optional. A specific time (e.g. '10:00', '10 AM') to find sessions occurring at that moment."
                            },
                            "sessionTitle": {
                                "type": "string",
                                "description": "Specific session title or number to look up."
                            }
                        }
                    }
                },
                {
                    "name": "quiz_results",
                    "description": "Retrieve quiz scores and results. can filter by student name or quiz title.",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "studentName": {
                                "type": "string",
                                "description": "Name of the student to find results for."
                            },
                            "quizTitle": {
                                "type": "string",
                                "description": "Title of the quiz."
                            }
                        }
                    }
                },
                {
                    "name": "event_gallery",
                    "description": "Retrieve photos and images from the event gallery.",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "tag": {
                                "type": "string",
                                "description": "Optional tag to filter images (e.g. 'CEO Immersion', 'Campus')."
                            }
                        }
                    }
                }
            ]
        }
    ]
};
